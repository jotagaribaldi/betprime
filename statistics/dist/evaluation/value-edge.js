// ============================================================
// BetPrime — Value Edge (Margem de Segurança)
// ============================================================
export const DEFAULT_EDGE_THRESHOLDS = {
    minEV: 0.03,
    minValueEdge: 0.02,
};
/**
 * Calcula Value Edge e verifica se atende margens mínimas.
 *
 * VALUE EDGE = prob_modelo - prob_implícita_mercado
 * EV = (prob_modelo × odd) - 1
 *
 * NÃO recomendar aposta somente porque EV > 0.
 * Exigir margem mínima configurável.
 */
export function calculateValueEdge(modelProbability, marketProbability, odd, thresholds = DEFAULT_EDGE_THRESHOLDS) {
    const valueEdgePP = modelProbability - marketProbability;
    const ev = (modelProbability * odd) - 1;
    const evPercent = ev * 100;
    const hasMinimumEdge = ev >= thresholds.minEV && valueEdgePP >= thresholds.minValueEdge;
    return {
        modelProbability,
        marketProbability,
        valueEdgePP,
        hasMinimumEdge,
        ev,
        evPercent,
    };
}
//# sourceMappingURL=value-edge.js.map