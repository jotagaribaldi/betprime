// ============================================================
// BetPrime — Types & Interfaces
// Motor de Decisão Estatística para Mercados de Futebol
// ============================================================
/** Configuração padrão */
export const DEFAULT_CONFIG = {
    gamesCount: 10,
    decayFactor: 0.92,
    h2hWeight: 0.15,
    leagueAvgGoals: 1.35,
    homeAdvantage: 1.15,
    maxGoals: 8,
    mode: 'basic',
    useXg: false,
    absenceImpacts: {
        low: 0.02,
        medium: 0.05,
        high: 0.10,
        very_high: 0.15,
    },
};
//# sourceMappingURL=types.js.map