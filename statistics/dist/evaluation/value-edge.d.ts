/** Resultado da análise de Value Edge */
export interface ValueEdgeResult {
    /** Probabilidade do modelo */
    modelProbability: number;
    /** Probabilidade implícita do mercado (sem margem) */
    marketProbability: number;
    /** Value Edge em pontos percentuais */
    valueEdgePP: number;
    /** Classificação */
    hasMinimumEdge: boolean;
    /** EV do mercado */
    ev: number;
    /** EV em porcentagem */
    evPercent: number;
}
/** Configuração de margens mínimas */
export interface EdgeThresholds {
    /** EV mínimo para recomendar (default 0.03 = 3%) */
    minEV: number;
    /** Value edge mínimo em pp (default 0.02 = 2pp) */
    minValueEdge: number;
}
export declare const DEFAULT_EDGE_THRESHOLDS: EdgeThresholds;
/**
 * Calcula Value Edge e verifica se atende margens mínimas.
 *
 * VALUE EDGE = prob_modelo - prob_implícita_mercado
 * EV = (prob_modelo × odd) - 1
 *
 * NÃO recomendar aposta somente porque EV > 0.
 * Exigir margem mínima configurável.
 */
export declare function calculateValueEdge(modelProbability: number, marketProbability: number, odd: number, thresholds?: EdgeThresholds): ValueEdgeResult;
//# sourceMappingURL=value-edge.d.ts.map