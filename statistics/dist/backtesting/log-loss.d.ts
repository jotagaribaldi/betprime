import type { LogLossResult } from '../types.js';
export interface BinaryLogLossInput {
    /** Probabilidade estimada pelo modelo [0, 1] */
    probability: number;
    /** Resultado observado (true = 1, false = 0) */
    outcome: boolean;
}
/**
 * Calcula o Log Loss (Cross-Entropy Loss) binário:
 * LogLoss = - (1 / N) * sum [ y * log(p) + (1 - y) * log(1 - p) ]
 *
 * Quanto menor o resultado, mais bem calibrado e confiante é o modelo.
 */
export declare function calculateLogLoss(predictions: BinaryLogLossInput[]): LogLossResult;
//# sourceMappingURL=log-loss.d.ts.map