import { describe, it, expect } from 'vitest';
import { calculateBrierScore, calculateMultiClassBrierScore } from '../src/backtesting/brier-score.js';

describe('Brier Score Calculation', () => {

  it('deve retornar score 0 para predições perfeitas (100% de acerto com probabilidade 1.0)', () => {
    const res = calculateBrierScore([
      { probability: 1.0, outcome: true },
      { probability: 0.0, outcome: false },
    ]);
    expect(res.score).toBe(0);
    expect(res.skillScore).toBe(100);
  });

  it('deve retornar score 0.25 para modelo ingênuo (chute 50%)', () => {
    const res = calculateBrierScore([
      { probability: 0.5, outcome: true },
      { probability: 0.5, outcome: false },
    ]);
    expect(res.score).toBe(0.25);
    expect(res.skillScore).toBe(0);
  });

  it('deve calcular corretamente para caso misto com 4 partidas', () => {
    // 0.8 (win) -> (0.8 - 1)^2 = 0.04
    // 0.6 (loss) -> (0.6 - 0)^2 = 0.36
    // 0.7 (win) -> (0.7 - 1)^2 = 0.09
    // 0.2 (loss) -> (0.2 - 0)^2 = 0.04
    // Soma = 0.53, média = 0.1325
    const res = calculateBrierScore([
      { probability: 0.8, outcome: true },
      { probability: 0.6, outcome: false },
      { probability: 0.7, outcome: true },
      { probability: 0.2, outcome: false },
    ]);
    expect(res.score).toBe(0.1325);
    expect(res.count).toBe(4);
    expect(res.skillScore).toBeGreaterThan(0);
  });

  it('deve calcular Brier Score multiclasse para 1X2', () => {
    const res = calculateMultiClassBrierScore([
      { probabilities: [0.6, 0.25, 0.15], actualIndex: 0 }, // Home Win
      { probabilities: [0.3, 0.40, 0.30], actualIndex: 1 }, // Draw
    ]);
    expect(res.count).toBe(2);
    expect(res.score).toBe(0.3925);
    expect(res.skillScore).toBeGreaterThan(0);
  });

  it('deve lidar com arrays vazios retornando score 0', () => {
    const res = calculateBrierScore([]);
    expect(res.score).toBe(0);
    expect(res.count).toBe(0);
  });
});
