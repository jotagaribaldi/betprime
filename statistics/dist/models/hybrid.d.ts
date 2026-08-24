/**
 * Probabilidades de um mercado (1X2, O/U, BTTS) do ponto de
 * vista do modelo e do mercado.
 */
export interface MarketProbPair {
    /** Probabilidade estimada pelo modelo Poisson */
    modelProb: number;
    /** Probabilidade implícita do mercado (sem margem) */
    marketProb: number;
}
/**
 * Resultado da probabilidade híbrida para um desfecho.
 */
export interface HybridProbResult {
    /** Probabilidade final híbrida */
    hybridProb: number;
    /** Probabilidade do modelo (Poisson) */
    modelProb: number;
    /** Probabilidade do mercado (sem margem) */
    marketProb: number;
    /** Diferença em pontos percentuais (modelo - mercado) */
    divergencePP: number;
    /** Peso efetivo do modelo usado (0–1) */
    modelWeight: number;
    /** Peso efetivo do mercado usado (0–1) */
    marketWeight: number;
}
/**
 * Conjunto de probabilidades híbridas para o 1X2.
 */
export interface Hybrid1X2Result {
    homeWin: HybridProbResult;
    draw: HybridProbResult;
    awayWin: HybridProbResult;
}
/**
 * Conjunto de probabilidades híbridas para Over/Under.
 */
export interface HybridOUResult {
    line: number;
    over: HybridProbResult;
    under: HybridProbResult;
}
/**
 * Conjunto de probabilidades híbridas para BTTS.
 */
export interface HybridBTTSResult {
    yes: HybridProbResult;
    no: HybridProbResult;
}
/**
 * Resultados completos do modelo híbrido.
 */
export interface HybridModelResult {
    matchResult: Hybrid1X2Result;
    overUnder25: HybridOUResult;
    btts: HybridBTTSResult;
    /** Peso usado para o modelo (0–1) */
    modelWeight: number;
    /** Peso usado para o mercado (0–1) */
    marketWeight: number;
}
/**
 * Odds de entrada fornecidas pelo usuário (para calcular prob. implícita sem margem).
 */
export interface MarketOddsInput {
    /** 1X2 */
    home?: number;
    draw?: number;
    away?: number;
    /** Over/Under 2.5 */
    over25?: number;
    under25?: number;
    /** BTTS */
    bttsYes?: number;
    bttsNo?: number;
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
export declare function calculateHybridModel(poissonProbs: {
    homeWin: number;
    draw: number;
    awayWin: number;
    over25: number;
    under25: number;
    bttsYes: number;
    bttsNo: number;
}, marketOdds: MarketOddsInput, modelWeight: number): HybridModelResult;
//# sourceMappingURL=hybrid.d.ts.map