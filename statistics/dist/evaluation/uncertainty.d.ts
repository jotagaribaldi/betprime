/**
 * Faixa de incerteza para uma probabilidade estimada.
 * Representa o intervalo de confiança informal baseado no
 * score de confiança do modelo e no tamanho da amostra.
 */
export interface UncertaintyBand {
    /** Probabilidade central (ponto estimado) */
    central: number;
    /** Limite inferior da faixa */
    lower: number;
    /** Limite superior da faixa */
    upper: number;
    /** Amplitude da faixa em pontos percentuais */
    halfWidthPP: number;
}
/**
 * EV Robusto — três cenários de Expected Value.
 *
 * Usa a faixa de incerteza da probabilidade para estimar
 * o melhor, pior e caso central de EV.
 */
export interface RobustEV {
    /** EV calculado com probabilidade central */
    central: number;
    /** EV calculado com limite inferior (pior cenário) */
    pessimistic: number;
    /** EV calculado com limite superior (melhor cenário) */
    optimistic: number;
    /** EV em % — central */
    centralPct: number;
    /** EV em % — pior cenário */
    pessimisticPct: number;
    /** EV em % — melhor cenário */
    optimisticPct: number;
    /**
     * Se VERDADEIRO, mesmo no cenário pessimista o EV é positivo.
     * Indica um VALUE ROBUSTO.
     */
    isRobustValue: boolean;
}
/**
 * Calcula a faixa de incerteza para uma probabilidade.
 *
 * A amplitude (halfWidth) é inversamente proporcional ao
 * score de confiança do modelo:
 * - Confiança 100% → halfWidth ≈ 1pp
 * - Confiança 50%  → halfWidth ≈ 5pp
 * - Confiança 0%   → halfWidth ≈ 12pp
 *
 * @param probability Probabilidade central estimada (0–1)
 * @param confidenceScore Score de confiança do modelo (0–100)
 */
export declare function calculateUncertaintyBand(probability: number, confidenceScore: number): UncertaintyBand;
/**
 * Calcula o EV Robusto para um mercado.
 *
 * Usa a faixa de incerteza da probabilidade para calcular
 * três cenários de EV: pessimista, central e otimista.
 *
 * @param probability Probabilidade central estimada (0–1)
 * @param odd Odd disponível no mercado
 * @param confidenceScore Score de confiança do modelo (0–100)
 */
export declare function calculateRobustEV(probability: number, odd: number, confidenceScore: number): RobustEV;
/**
 * Verifica se uma aposta é um "Possível Falso Value".
 *
 * Falso Value ocorre quando o modelo mostra divergência elevada
 * em relação ao mercado, mas a confiança do modelo é baixa.
 * Nesses casos o modelo pode estar errado, não o mercado.
 *
 * Critérios:
 * - Divergência modelo vs. mercado > `divergenceThreshold` pp
 * - Confiança do modelo < `confidenceThreshold`
 *
 * @param modelProb Probabilidade do modelo (0–1)
 * @param marketProb Probabilidade do mercado sem margem (0–1)
 * @param confidenceScore Score de confiança (0–100)
 * @param divergenceThreshold Limiar de divergência em pp (default 10pp)
 * @param confidenceThreshold Limiar de confiança mínima (default 50)
 */
export declare function detectFalseValue(modelProb: number, marketProb: number, confidenceScore: number, divergenceThreshold?: number, confidenceThreshold?: number): boolean;
//# sourceMappingURL=uncertainty.d.ts.map