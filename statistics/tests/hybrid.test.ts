import { describe, it, expect } from 'vitest';
import { calculateHybridModel } from '../src/models/hybrid.js';

describe('Hybrid Model', () => {
  const poissonProbs = {
    homeWin: 0.46,
    draw: 0.25,
    awayWin: 0.29,
    over25: 0.50,
    under25: 0.50,
    bttsYes: 0.54,
    bttsNo: 0.46,
  };

  it('should blend homeWin probability between model and market', () => {
    const odds = { home: 2.40, draw: 3.18, away: 3.60 };
    const result = calculateHybridModel(poissonProbs, odds, 0.6);

    const marketHome = 1 / 2.40;
    const rawTotal = 1 / 2.40 + 1 / 3.18 + 1 / 3.60;
    const marketHomeNorm = marketHome / rawTotal;

    const expected = 0.6 * poissonProbs.homeWin + 0.4 * marketHomeNorm;
    expect(result.matchResult.homeWin.hybridProb).toBeCloseTo(expected, 3);
  });

  it('should return model weights summing to 1', () => {
    const odds = { home: 2.40, draw: 3.18, away: 3.60 };
    const result = calculateHybridModel(poissonProbs, odds, 0.6);
    expect(result.modelWeight + result.marketWeight).toBeCloseTo(1, 10);
  });

  it('should use pure model when no odds provided', () => {
    const result = calculateHybridModel(poissonProbs, {}, 0.6);
    expect(result.matchResult.homeWin.hybridProb).toBeCloseTo(poissonProbs.homeWin, 5);
    expect(result.matchResult.homeWin.modelWeight).toBe(1);
  });

  it('should handle Over/Under blending', () => {
    const odds = { over25: 2.36, under25: 1.62 };
    const result = calculateHybridModel(poissonProbs, odds, 0.6);
    expect(result.overUnder25.over.hybridProb).toBeGreaterThan(0);
    expect(result.overUnder25.over.hybridProb).toBeLessThan(1);
  });

  it('should have correct divergence in PP', () => {
    const odds = { home: 2.40, draw: 3.18, away: 3.60 };
    const result = calculateHybridModel(poissonProbs, odds, 0.6);
    const divPP = result.matchResult.homeWin.divergencePP;
    // Model is ~46%, market is ~41% → positive divergence
    expect(divPP).toBeGreaterThan(0);
  });
});
