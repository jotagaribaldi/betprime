import type { LogLossResult } from '../types.js';

export interface BinaryLogLossInput {
  /** Probabilidade estimada pelo modelo [0, 1] */
  probability: number;
  /** Resultado observado (true = 1, false = 0) */
  outcome: boolean;
}

/** Epsilon para truncamento numérico evitando log(0) */
const EPSILON = 1e-15;

/**
 * Calcula o Log Loss (Cross-Entropy Loss) binário:
 * LogLoss = - (1 / N) * sum [ y * log(p) + (1 - y) * log(1 - p) ]
 *
 * Quanto menor o resultado, mais bem calibrado e confiante é o modelo.
 */
export function calculateLogLoss(predictions: BinaryLogLossInput[]): LogLossResult {
  if (!predictions || predictions.length === 0) {
    return {
      loss: 0,
      count: 0,
    };
  }

  let totalLoss = 0;

  for (const pred of predictions) {
    const y = pred.outcome ? 1 : 0;
    // Clip de probabilidade entre [EPSILON, 1 - EPSILON]
    const p = Math.max(EPSILON, Math.min(1 - EPSILON, pred.probability));

    const sampleLoss = -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
    totalLoss += sampleLoss;
  }

  const loss = totalLoss / predictions.length;

  return {
    loss: Number(loss.toFixed(4)),
    count: predictions.length,
  };
}
