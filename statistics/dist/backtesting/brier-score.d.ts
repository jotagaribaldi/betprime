import type { BrierScoreResult } from '../types.js';
/**
 * Interface para uma predição binária com o resultado observado
 */
export interface BinaryPrediction {
    /** Probabilidade estimada pelo modelo [0, 1] */
    probability: number;
    /** Resultado observado (true = 1, false = 0) */
    outcome: boolean;
}
/**
 * Interface para uma predição multiclasse (ex: 1X2)
 */
export interface MultiClassPrediction {
    /** Vetor de probabilidades (ex: [home, draw, away]) cuja soma é 1.0 */
    probabilities: number[];
    /** Índice do evento ocorrido (ex: 0 para Home, 1 para Draw, 2 para Away) */
    actualIndex: number;
}
/**
 * Calcula o Brier Score binário para um conjunto de eventos
 * BS = (1 / N) * sum((probabilidade - resultado)^2)
 *
 * Onde:
 * - 0.0 indica calibração perfeita (previu 100% no resultado correto)
 * - 0.25 indica modelo ingênuo (chutou 50% para tudo)
 * - 1.0 indica erro absoluto (previu 100% no lado oposto)
 */
export declare function calculateBrierScore(predictions: BinaryPrediction[]): BrierScoreResult;
/**
 * Calcula o Brier Score multiclasse (ex: 1X2)
 * BS = (1 / N) * sum_i sum_k (p_ik - o_ik)^2
 */
export declare function calculateMultiClassBrierScore(predictions: MultiClassPrediction[]): BrierScoreResult;
//# sourceMappingURL=brier-score.d.ts.map