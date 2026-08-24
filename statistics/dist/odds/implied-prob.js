// ============================================================
// BetPrime — Probabilidade Implícita
// Calcula probabilidade implícita a partir de odds decimais
// ============================================================
/**
 * Converte odd decimal para probabilidade implícita.
 * P_implícita = 1 / odd
 */
export function impliedProbability(odd) {
    if (odd <= 0)
        throw new Error('Odd deve ser positiva');
    if (odd < 1)
        throw new Error('Odd decimal deve ser >= 1.0');
    return 1 / odd;
}
/**
 * Converte probabilidade para odd decimal.
 * Odd = 1 / probabilidade
 */
export function probabilityToOdd(probability) {
    if (probability <= 0 || probability > 1)
        throw new Error('Probabilidade deve estar entre 0 e 1');
    return 1 / probability;
}
/**
 * Calcula probabilidades implícitas para um conjunto de odds
 * de mercados mutuamente exclusivos (ex: 1X2, Over/Under, BTTS).
 */
export function impliedProbabilities(odds) {
    return odds.map(impliedProbability);
}
//# sourceMappingURL=implied-prob.js.map