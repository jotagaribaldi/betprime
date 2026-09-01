import { describe, it, expect } from 'vitest';
import { calculateCLV, calculatePortfolioCLV } from '../src/backtesting/clv.js';

describe('CLV (Closing Line Value)', () => {

  it('deve identificar CLV positivo quando a odd da aposta é maior que a odd de fechamento', () => {
    const res = calculateCLV(2.40, 2.20);
    expect(rec => rec).toBeDefined();
    expect(res.clvPercent).toBe(9.09);
    expect(res.beatClosingLine).toBe(true);
  });

  it('deve identificar CLV negativo quando a odd da aposta é menor que a odd de fechamento', () => {
    const res = calculateCLV(1.80, 2.00);
    expect(res.clvPercent).toBe(-10.00);
    expect(res.beatClosingLine).toBe(false);
  });

  it('deve calcular a média de CLV do portfólio', () => {
    const portfolio = [
      { placedOdd: 2.40, closingOdd: 2.20 }, // +9.09%
      { placedOdd: 1.95, closingOdd: 1.90 }, // +2.63%
      { placedOdd: 1.80, closingOdd: 2.00 }, // -10.00%
    ];

    const stats = calculatePortfolioCLV(portfolio);
    expect(stats.validCount).toBe(3);
    expect(stats.beatClosingRate).toBeCloseTo(66.67, 1);
    expect(stats.avgClvPercent).toBeGreaterThan(-1);
  });
});
