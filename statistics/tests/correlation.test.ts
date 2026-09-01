import { describe, it, expect } from 'vitest';
import { calculateAllCorrelations, calculateMarketCorrelation, jointProbability } from '../src/evaluation/correlation.js';
import { generateScoreMatrix } from '../src/models/poisson.js';

const matrix = generateScoreMatrix(1.55, 1.15, 8);

describe('Market Correlation — Joint Probability', () => {
  it('Over 2.5 ∩ BTTS Sim should be less than min(P(over25), P(bttsYes))', () => {
    const joint = jointProbability(matrix, 'over25', 'bttsYes');
    const pO = jointProbability(matrix, 'over25', 'over25'); // = P(over25) desde que seja predicato simples
    // Usar correlação para pegar a probabilidade individualmente
    const corr = calculateMarketCorrelation(matrix, 'over25', 'bttsYes');
    expect(joint).toBeLessThan(corr.probA);
    expect(joint).toBeLessThan(corr.probB);
    expect(joint).toBeGreaterThan(0);
  });

  it('Over 2.5 ∩ Under 2.5 should be ~0 (exclusive)', () => {
    const joint = jointProbability(matrix, 'over25', 'under25');
    expect(joint).toBeCloseTo(0, 5);
  });

  it('homeWin ∩ awayWin should be 0 (exclusive)', () => {
    const joint = jointProbability(matrix, 'homeWin', 'awayWin');
    expect(joint).toBeCloseTo(0, 5);
  });
});

describe('Market Correlation — Phi Coefficient', () => {
  it('Over 2.5 and BTTS Sim should have positive correlation', () => {
    const corr = calculateMarketCorrelation(matrix, 'over25', 'bttsYes');
    expect(corr.phi).toBeGreaterThan(0);
  });

  it('Over 2.5 and Under 2.5 should have phi ≈ -1 (nearly exclusive)', () => {
    const corr = calculateMarketCorrelation(matrix, 'over25', 'under25');
    expect(corr.phi).toBeLessThan(-0.9);
  });

  it('Draw and Under 2.5 should have positive correlation (draws tend to be lower score)', () => {
    const corr = calculateMarketCorrelation(matrix, 'draw', 'under25');
    expect(corr.phi).toBeGreaterThan(0);
  });

  it('homeWin and awayWin should have phi ≈ -1', () => {
    const corr = calculateMarketCorrelation(matrix, 'homeWin', 'awayWin');
    expect(corr.phi).toBeLessThan(-0.5);
  });

  it('Over 1.5 and BTTS Sim should have positive phi', () => {
    const corr = calculateMarketCorrelation(matrix, 'over15', 'bttsYes');
    expect(corr.phi).toBeGreaterThan(0);
  });
});

describe('Market Correlation — Strength Classification', () => {
  it('Over 2.5 + BTTS Sim should be forte_positiva or moderada_positiva', () => {
    const corr = calculateMarketCorrelation(matrix, 'over25', 'bttsYes');
    expect(['forte_positiva', 'moderada_positiva']).toContain(corr.strength);
  });

  it('homeWin + awayWin should be forte_negativa', () => {
    const corr = calculateMarketCorrelation(matrix, 'homeWin', 'awayWin');
    expect(corr.strength).toBe('forte_negativa');
  });
});

describe('Market Correlation — All Pairs', () => {
  it('should return 12 correlation pairs', () => {
    const corrs = calculateAllCorrelations(matrix);
    expect(corrs).toHaveLength(12);
  });

  it('all phi values should be between -1 and 1', () => {
    const corrs = calculateAllCorrelations(matrix);
    for (const c of corrs) {
      expect(c.phi).toBeGreaterThanOrEqual(-1);
      expect(c.phi).toBeLessThanOrEqual(1);
    }
  });

  it('all probabilities should be between 0 and 1', () => {
    const corrs = calculateAllCorrelations(matrix);
    for (const c of corrs) {
      expect(c.probA).toBeGreaterThanOrEqual(0);
      expect(c.probA).toBeLessThanOrEqual(1);
      expect(c.probB).toBeGreaterThanOrEqual(0);
      expect(c.probB).toBeLessThanOrEqual(1);
      expect(c.jointProbability).toBeGreaterThanOrEqual(0);
      expect(c.jointProbability).toBeLessThanOrEqual(1);
    }
  });
});
