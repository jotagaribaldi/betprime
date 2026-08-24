// ============================================================
// BetPrime — Modelo Híbrido Poisson × Mercado
// Combina probabilidade do modelo próprio com consenso de mercado
// Firststeps.md — seção 17: Calibração do Modelo
// ============================================================
/**
 * Calcula a probabilidade híbrida para um único desfecho.
 *
 * prob_final = w_model × prob_modelo + w_market × prob_mercado
 *
 * @param modelProb Probabilidade do modelo Poisson (0–1)
 * @param marketProb Probabilidade implícita do mercado, SEM margem (0–1)
 * @param modelWeight Peso do modelo (0–1)
 */
function blendProbability(modelProb, marketProb, modelWeight) {
    const marketWeight = 1 - modelWeight;
    const hybridProb = modelWeight * modelProb + marketWeight * marketProb;
    const divergencePP = (modelProb - marketProb) * 100;
    return {
        hybridProb: Math.max(0.001, Math.min(0.999, hybridProb)),
        modelProb,
        marketProb,
        divergencePP,
        modelWeight,
        marketWeight,
    };
}
/**
 * Remove a margem de um conjunto de odds mutuamente exclusivas.
 * Retorna as probabilidades normalizadas (sem overround).
 */
function removeMarginFromOdds(odds) {
    const raws = odds.map(o => (o > 1 ? 1 / o : 0));
    const total = raws.reduce((s, v) => s + v, 0);
    if (total <= 0)
        return raws;
    return raws.map(r => r / total);
}
/**
 * Remove a margem de um par Over/Under.
 */
function removeOUMargin(overOdd, underOdd) {
    const [over, under] = removeMarginFromOdds([overOdd, underOdd]);
    return [over, under];
}
/**
 * Calcula o modelo híbrido combinando Poisson com odds de mercado.
 *
 * Se as odds de um mercado não forem fornecidas, retorna as probabilidades
 * puras do modelo (sem blending para aquele mercado).
 *
 * @param poissonProbs Probabilidades calculadas pelo motor Poisson
 * @param marketOdds Odds do mercado inseridas pelo usuário
 * @param modelWeight Peso do modelo (0–1); default: calculado via Confidence
 */
export function calculateHybridModel(poissonProbs, marketOdds, modelWeight) {
    const marketWeight = 1 - modelWeight;
    // ── 1X2 ──────────────────────────────────────────────────────────────────────
    let homeWin;
    let draw;
    let awayWin;
    if (marketOdds.home && marketOdds.draw && marketOdds.away &&
        marketOdds.home > 1 && marketOdds.draw > 1 && marketOdds.away > 1) {
        const [mHome, mDraw, mAway] = removeMarginFromOdds([
            marketOdds.home, marketOdds.draw, marketOdds.away
        ]);
        homeWin = blendProbability(poissonProbs.homeWin, mHome, modelWeight);
        draw = blendProbability(poissonProbs.draw, mDraw, modelWeight);
        awayWin = blendProbability(poissonProbs.awayWin, mAway, modelWeight);
    }
    else {
        // Sem odds de mercado → usa modelo puro
        homeWin = blendProbability(poissonProbs.homeWin, poissonProbs.homeWin, 1);
        draw = blendProbability(poissonProbs.draw, poissonProbs.draw, 1);
        awayWin = blendProbability(poissonProbs.awayWin, poissonProbs.awayWin, 1);
    }
    // ── Over/Under 2.5 ───────────────────────────────────────────────────────────
    let over25;
    let under25;
    if (marketOdds.over25 && marketOdds.under25 &&
        marketOdds.over25 > 1 && marketOdds.under25 > 1) {
        const [mOver, mUnder] = removeOUMargin(marketOdds.over25, marketOdds.under25);
        over25 = blendProbability(poissonProbs.over25, mOver, modelWeight);
        under25 = blendProbability(poissonProbs.under25, mUnder, modelWeight);
    }
    else {
        over25 = blendProbability(poissonProbs.over25, poissonProbs.over25, 1);
        under25 = blendProbability(poissonProbs.under25, poissonProbs.under25, 1);
    }
    // ── BTTS ─────────────────────────────────────────────────────────────────────
    let bttsYes;
    let bttsNo;
    if (marketOdds.bttsYes && marketOdds.bttsNo &&
        marketOdds.bttsYes > 1 && marketOdds.bttsNo > 1) {
        const [mYes, mNo] = removeOUMargin(marketOdds.bttsYes, marketOdds.bttsNo);
        bttsYes = blendProbability(poissonProbs.bttsYes, mYes, modelWeight);
        bttsNo = blendProbability(poissonProbs.bttsNo, mNo, modelWeight);
    }
    else {
        bttsYes = blendProbability(poissonProbs.bttsYes, poissonProbs.bttsYes, 1);
        bttsNo = blendProbability(poissonProbs.bttsNo, poissonProbs.bttsNo, 1);
    }
    return {
        matchResult: { homeWin, draw, awayWin },
        overUnder25: { line: 2.5, over: over25, under: under25 },
        btts: { yes: bttsYes, no: bttsNo },
        modelWeight,
        marketWeight,
    };
}
//# sourceMappingURL=hybrid.js.map