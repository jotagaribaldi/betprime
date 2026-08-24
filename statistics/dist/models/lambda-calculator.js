// ============================================================
// BetPrime — Lambda Calculator
// Estima λ_home e λ_away a partir dos dados das equipes
// ============================================================
/**
 * Calcula pesos temporais com decaimento exponencial.
 * Jogos mais recentes têm maior peso.
 */
function temporalWeights(count, decay) {
    const weights = [];
    for (let i = 0; i < count; i++) {
        // i=0 é o jogo mais antigo, i=count-1 é o mais recente
        weights.push(Math.pow(decay, count - 1 - i));
    }
    // Normalizar para que a soma = 1
    const sum = weights.reduce((a, b) => a + b, 0);
    return weights.map(w => w / sum);
}
/** Calcula média ponderada */
function weightedAvg(values, weights) {
    let sum = 0;
    let wSum = 0;
    for (let i = 0; i < values.length; i++) {
        sum += values[i] * weights[i];
        wSum += weights[i];
    }
    return wSum === 0 ? 0 : sum / wSum;
}
/** Filtra jogos em casa ou fora */
function filterByVenue(games, isHome) {
    return games.filter(g => g.isHome === isHome);
}
/**
 * Calcula ajuste baseado na força dos adversários (SOS - Strength of Schedule).
 * Se adversários tiveram rating acima da média, os resultados são mais valiosos.
 */
function strengthOfScheduleAdjustment(games, leagueAvg) {
    const gamesWithRating = games.filter(g => g.opponentRating !== undefined);
    if (gamesWithRating.length === 0)
        return { attack: 1.0, defense: 1.0 };
    const avgRating = gamesWithRating.reduce((sum, g) => sum + (g.opponentRating ?? 1500), 0) / gamesWithRating.length;
    const baseline = 1500; // Elo médio assumido
    // Adversários mais fortes -> defesa deles é melhor -> gols marcados valem mais
    const factor = avgRating / baseline;
    return {
        attack: 1 + (factor - 1) * 0.3, // ajuste suave
        defense: 1 + (1 - factor) * 0.3, // inverso para defesa
    };
}
/**
 * Calcula o ajuste de desfalques no lambda.
 * Atacante ausente -> reduz gols marcados
 * Zagueiro/goleiro ausente -> aumenta gols sofridos
 */
function absenceAdjustment(absences, impacts) {
    let attackReduction = 0;
    let defenseIncrease = 0;
    for (const a of absences) {
        const impactValue = impacts[a.impact] ?? 0;
        if (a.position === 'forward' || a.position === 'midfielder') {
            attackReduction += impactValue;
        }
        if (a.position === 'defender' || a.position === 'goalkeeper') {
            defenseIncrease += impactValue;
        }
    }
    // Limitar ajustes para não distorcer demais
    return {
        attackReduction: Math.min(attackReduction, 0.35),
        defenseIncrease: Math.min(defenseIncrease, 0.35),
    };
}
/**
 * Calcula lambdas (gols esperados) do mandante e visitante.
 */
export function calculateLambdas(homeTeam, awayTeam, h2h, config) {
    const { decayFactor, h2hWeight, leagueAvgGoals, homeAdvantage, absenceImpacts } = config;
    // ---- Limitar jogos ao configurado ----
    const homeGames = homeTeam.recentGames.slice(-config.gamesCount);
    const awayGames = awayTeam.recentGames.slice(-config.gamesCount);
    // ---- Pesos temporais ----
    const homeWeights = temporalWeights(homeGames.length, decayFactor);
    const awayWeights = temporalWeights(awayGames.length, decayFactor);
    // ---- Separar mandante/visitante (jogos em casa e fora) ----
    const homeAtHome = filterByVenue(homeGames, true);
    const awayAtAway = filterByVenue(awayGames, false);
    // Se não há dados suficientes de mando, usar todos os jogos com peso menor
    const useHomeVenue = homeAtHome.length >= 3;
    const useAwayVenue = awayAtAway.length >= 3;
    // ---- Médias ponderadas ----
    // Mandante: gols marcados e sofridos (priorizar jogos em casa)
    let homeAvgScored;
    let homeAvgConceded;
    if (useHomeVenue) {
        const venueWeights = temporalWeights(homeAtHome.length, decayFactor);
        const generalScored = weightedAvg(homeGames.map(g => g.goalsScored), homeWeights);
        const generalConceded = weightedAvg(homeGames.map(g => g.goalsConceded), homeWeights);
        const venueScored = weightedAvg(homeAtHome.map(g => g.goalsScored), venueWeights);
        const venueConceded = weightedAvg(homeAtHome.map(g => g.goalsConceded), venueWeights);
        // 60% peso mando, 40% geral
        homeAvgScored = 0.6 * venueScored + 0.4 * generalScored;
        homeAvgConceded = 0.6 * venueConceded + 0.4 * generalConceded;
    }
    else {
        homeAvgScored = weightedAvg(homeGames.map(g => g.goalsScored), homeWeights);
        homeAvgConceded = weightedAvg(homeGames.map(g => g.goalsConceded), homeWeights);
    }
    // Visitante: priorizar jogos fora
    let awayAvgScored;
    let awayAvgConceded;
    if (useAwayVenue) {
        const venueWeights = temporalWeights(awayAtAway.length, decayFactor);
        const generalScored = weightedAvg(awayGames.map(g => g.goalsScored), awayWeights);
        const generalConceded = weightedAvg(awayGames.map(g => g.goalsConceded), awayWeights);
        const venueScored = weightedAvg(awayAtAway.map(g => g.goalsScored), venueWeights);
        const venueConceded = weightedAvg(awayAtAway.map(g => g.goalsConceded), venueWeights);
        awayAvgScored = 0.6 * venueScored + 0.4 * generalScored;
        awayAvgConceded = 0.6 * venueConceded + 0.4 * generalConceded;
    }
    else {
        awayAvgScored = weightedAvg(awayGames.map(g => g.goalsScored), awayWeights);
        awayAvgConceded = weightedAvg(awayGames.map(g => g.goalsConceded), awayWeights);
    }
    // ---- Forças relativas ----
    const homeAttack = homeAvgScored / leagueAvgGoals;
    const homeDefense = homeAvgConceded / leagueAvgGoals;
    const awayAttack = awayAvgScored / leagueAvgGoals;
    const awayDefense = awayAvgConceded / leagueAvgGoals;
    // ---- Lambda base ----
    let lambdaHome = homeAttack * awayDefense * leagueAvgGoals * homeAdvantage;
    let lambdaAway = awayAttack * homeDefense * leagueAvgGoals;
    // ---- Ajuste SOS ----
    const homeSOS = strengthOfScheduleAdjustment(homeGames, leagueAvgGoals);
    const awaySOS = strengthOfScheduleAdjustment(awayGames, leagueAvgGoals);
    lambdaHome *= homeSOS.attack;
    lambdaAway *= awaySOS.attack;
    // ---- Ajuste H2H ----
    let h2hAdj = { home: 0, away: 0 };
    if (h2h && h2h.matches.length > 0 && h2hWeight > 0) {
        const h2hGames = h2h.matches.slice(-config.gamesCount);
        const h2hWeights = temporalWeights(h2hGames.length, decayFactor);
        let h2hHomeGoals = [];
        let h2hAwayGoals = [];
        for (const m of h2hGames) {
            if (m.homeTeam === h2h.currentHomeTeam) {
                h2hHomeGoals.push(m.homeGoals);
                h2hAwayGoals.push(m.awayGoals);
            }
            else {
                h2hHomeGoals.push(m.awayGoals);
                h2hAwayGoals.push(m.homeGoals);
            }
        }
        const h2hAvgHome = weightedAvg(h2hHomeGoals, h2hWeights);
        const h2hAvgAway = weightedAvg(h2hAwayGoals, h2hWeights);
        h2hAdj = {
            home: (h2hAvgHome - lambdaHome) * h2hWeight,
            away: (h2hAvgAway - lambdaAway) * h2hWeight,
        };
        lambdaHome += h2hAdj.home;
        lambdaAway += h2hAdj.away;
    }
    // ---- Ajuste desfalques ----
    const homeAbsAdj = absenceAdjustment(homeTeam.absences, absenceImpacts);
    const awayAbsAdj = absenceAdjustment(awayTeam.absences, absenceImpacts);
    lambdaHome *= (1 - homeAbsAdj.attackReduction);
    lambdaHome += lambdaHome * awayAbsAdj.defenseIncrease;
    lambdaAway *= (1 - awayAbsAdj.attackReduction);
    lambdaAway += lambdaAway * homeAbsAdj.defenseIncrease;
    // ---- Garantir limites razoáveis ----
    lambdaHome = Math.max(0.15, Math.min(lambdaHome, 5.0));
    lambdaAway = Math.max(0.15, Math.min(lambdaAway, 5.0));
    const breakdown = {
        homeAttack, homeDefense, awayAttack, awayDefense,
        homeAvgGoalsScored: homeAvgScored,
        homeAvgGoalsConceded: homeAvgConceded,
        awayAvgGoalsScored: awayAvgScored,
        awayAvgGoalsConceded: awayAvgConceded,
        h2hAdjustment: h2hAdj,
        absenceAdjustment: {
            home: -homeAbsAdj.attackReduction,
            away: -awayAbsAdj.attackReduction,
        },
        sosAdjustment: {
            home: homeSOS.attack,
            away: awaySOS.attack,
        },
    };
    return {
        lambdaHome,
        lambdaAway,
        expectedTotalGoals: lambdaHome + lambdaAway,
        breakdown,
    };
}
//# sourceMappingURL=lambda-calculator.js.map