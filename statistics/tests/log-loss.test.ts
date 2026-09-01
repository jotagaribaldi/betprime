import { describe, it, expect } from 'vitest';
import { calculateLogLoss } from '../src/backtesting/log-loss.js';

describe('Log Loss Calculation', () => {

  it('deve calcular Log Loss próximo a 0 para previsões quase perfeitas', () => {
    const res = calculateLogLoss([
      { probability: 0.99, outcome: true },
      { probability: 0.01, outcome: false },
    ]);
    expect(res.loss).toBeLessThan(0.02);
    expect(res.count).toBe(2);
  });

  it('deve calcular Log Loss igual a -ln(0.5) ≈ 0.6931 para modelo ingênuo (50%)', () => {
    const res = calculateLogLoss([
      { probability: 0.5, outcome: true },
      { probability: 0.5, outcome: false },
    ]);
    expect(res.loss).toBeCloseTo(0.6931, 3);
  });

  it('deve aplicar clipping em probabilidades extremas 0 e 1 sem gerar Infinity ou NaN', () => {
    const res = calculateLogLoss([
      { probability: 1.0, outcome: true },
      { probability: 0.0, outcome: false },
    ]);
    expect(Number.isNaN(res.loss)).toBe(false);
    expect(Number.isFinite(res.loss)).toBe(true);
    expect(res.loss).toBeCloseTo(0, 3);
  });

  it('deve penalizar previsões superconfiantes mas erradas', () => {
    const resGood = calculateLogLoss([{ probability: 0.6, outcome: false }]);
    const resBad = calculateLogLoss([{ probability: 0.95, outcome: false }]);

    expect(resBad.loss).toBeGreaterThan(resGood.loss);
  });
});
