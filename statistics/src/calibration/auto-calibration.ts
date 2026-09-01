import type { CalibrationResult } from '../types.js';
import { calculateBrierScore } from '../backtesting/brier-score.js';

export interface HistoricalMatchForCalibration {
  modelProb: number;
  marketProb: number;
  actualOutcome: boolean;
}

/**
 * Otimiza os pesos híbridos (peso_modelo * prob_modelo + peso_mercado * prob_mercado)
 * buscando a combinação que minimiza o Brier Score no histórico.
 */
export function optimizeModelWeights(
  records: HistoricalMatchForCalibration[]
): CalibrationResult {
  if (!records || records.length === 0) {
    return {
      optimalModelWeight: 0.6,
      optimalMarketWeight: 0.4,
      minBrierScore: 0,
      originalBrierScore: 0,
      weightGrid: [],
    };
  }

  // Brier Score original com peso padrão 0.60 Modelo / 0.40 Mercado
  const originalInputs = records.map((r) => ({
    probability: 0.6 * r.modelProb + 0.4 * r.marketProb,
    outcome: r.actualOutcome,
  }));
  const originalBrierScore = calculateBrierScore(originalInputs).score;

  const weightGrid: Array<{ weightModel: number; weightMarket: number; brierScore: number }> = [];

  let bestWeightModel = 0.6;
  let minBrierScore = Infinity;

  // Grid search de 0.00 a 1.00 com incremento de 0.05
  for (let w = 0; w <= 1.001; w += 0.05) {
    const weightModel = Number(w.toFixed(2));
    const weightMarket = Number((1 - weightModel).toFixed(2));

    const inputs = records.map((r) => ({
      probability: weightModel * r.modelProb + weightMarket * r.marketProb,
      outcome: r.actualOutcome,
    }));

    const brier = calculateBrierScore(inputs).score;
    weightGrid.push({ weightModel, weightMarket, brierScore: brier });

    if (brier < minBrierScore) {
      minBrierScore = brier;
      bestWeightModel = weightModel;
    }
  }

  return {
    optimalModelWeight: bestWeightModel,
    optimalMarketWeight: Number((1 - bestWeightModel).toFixed(2)),
    minBrierScore: Number(minBrierScore.toFixed(4)),
    originalBrierScore,
    weightGrid,
  };
}
