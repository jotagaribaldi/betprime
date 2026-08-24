// ============================================================
// BetPrime — Kelly Criterion
// Gestão de banca com Kelly fracionário
// ============================================================
export const DEFAULT_BANKROLL_CONFIG = {
    bankroll: 1000,
    kellyFraction: 'quarter',
    maxStakePercent: 0.02,
};
/**
 * Calcula o Kelly Criterion.
 *
 * f* = (b×p - q) / b
 *
 * Onde:
 *   b = odd - 1 (net decimal odds)
 *   p = probabilidade estimada de ganhar
 *   q = 1 - p (probabilidade de perder)
 *
 * Se f* <= 0, não há edge e não se deve apostar.
 *
 * SEMPRE usar Kelly fracionário (1/4 Kelly recomendado)
 * para reduzir volatilidade.
 */
export function calculateKelly(probability, odd, config = DEFAULT_BANKROLL_CONFIG) {
    if (probability <= 0 || probability >= 1)
        throw new Error('Probabilidade deve estar entre 0 e 1');
    if (odd <= 1)
        throw new Error('Odd deve ser > 1');
    const b = odd - 1; // net odds
    const p = probability;
    const q = 1 - p;
    const fullKelly = (b * p - q) / b;
    const halfKelly = fullKelly / 2;
    const quarterKelly = fullKelly / 4;
    const hasEdge = fullKelly > 0;
    // Selecionar fração
    let fraction;
    switch (config.kellyFraction) {
        case 'full':
            fraction = fullKelly;
            break;
        case 'half':
            fraction = halfKelly;
            break;
        case 'quarter':
        default:
            fraction = quarterKelly;
            break;
    }
    const suggestedStake = hasEdge ? Math.max(0, fraction * config.bankroll) : 0;
    const maxStake = config.bankroll * config.maxStakePercent;
    const cappedStake = Math.min(suggestedStake, maxStake);
    return {
        fullKelly: Math.max(0, fullKelly),
        halfKelly: Math.max(0, halfKelly),
        quarterKelly: Math.max(0, quarterKelly),
        suggestedStake,
        cappedStake,
        hasEdge,
    };
}
//# sourceMappingURL=kelly.js.map