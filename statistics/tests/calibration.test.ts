import { describe, it, expect } from 'vitest';
import { optimizeModelWeights } from '../src/calibration/auto-calibration.js';

describe('Auto Calibration (Model vs. Market Weights Optimization)', () => {

  it('deve encontrar pesos ideais que minimizam o Brier Score', () => {
    // Cenário onde o mercado foi 100% mais preciso que o modelo
    const history = [
      { modelProb: 0.80, marketProb: 0.20, actualOutcome: false },
      { modelProb: 0.90, marketProb: 0.30, actualOutcome: false },
      { modelProb: 0.20, marketProb: 0.70, actualOutcome: true },
      { modelProb: 0.10, marketProb: 0.85, actualOutcome: true },
    ];

    const result = optimizeModelWeights(history);

    expect(result.optimalModelWeight).toBeLessThan(0.4);
    expect(result.optimalMarketWeight).toBeGreaterThan(0.6);
    expect(result.minBrierScore).toBeLessThan(result.originalBrierScore);
    expect(result.weightGrid.length).toBeGreaterThan(15);
  });

  it('deve favorecer o modelo próprio quando este é mais acurado', () => {
    const history = [
      { modelProb: 0.90, marketProb: 0.40, actualOutcome: true },
      { modelProb: 0.85, marketProb: 0.35, actualOutcome: true },
      { modelProb: 0.10, marketProb: 0.50, actualOutcome: false },
      { modelProb: 0.05, marketProb: 0.45, actualOutcome: false },
    ];

    const result = optimizeModelWeights(history);
    expect(result.optimalModelWeight).toBeGreaterThanOrEqual(0.7);
  });
});
