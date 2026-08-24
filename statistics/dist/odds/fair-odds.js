// ============================================================
// BetPrime — Odd Justa (Fair Odds)
// ============================================================
/**
 * Calcula a odd justa a partir da probabilidade final estimada.
 * Fair Odd = 1 / P_final
 */
export function fairOdd(probability) {
    if (probability <= 0 || probability > 1)
        throw new Error('Probabilidade deve estar entre 0 e 1');
    return 1 / probability;
}
/**
 * Compara odd disponível com odd justa.
 *
 * Se odd_disponível > odd_justa, existe potencial value.
 */
export function compareFairOdd(probability, availableOdd) {
    const fair = fairOdd(probability);
    const oddsEdge = availableOdd - fair;
    const oddsEdgePercent = (oddsEdge / fair) * 100;
    return {
        probability,
        fairOdd: fair,
        availableOdd,
        hasValue: availableOdd > fair,
        oddsEdge,
        oddsEdgePercent,
    };
}
//# sourceMappingURL=fair-odds.js.map