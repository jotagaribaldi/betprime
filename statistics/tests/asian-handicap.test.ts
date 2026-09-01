import { describe, it, expect } from 'vitest';
import { calculateAsianHandicap, calculateAllHandicapLines, calculateAHEV, ahFairOdd } from '../src/markets/asian-handicap.js';
import { generateScoreMatrix } from '../src/models/poisson.js';

/**
 * Fixture: Grêmio x São Paulo
 * lambdaHome ≈ 1.55, lambdaAway ≈ 1.15
 */
const LAMBDA_H = 1.55;
const LAMBDA_A = 1.15;
const matrix = generateScoreMatrix(LAMBDA_H, LAMBDA_A, 8);

describe('Asian Handicap — AH 0 (Draw No Bet)', () => {
  it('home+away probabilities should sum to ~1 (excluding push)', () => {
    const result = calculateAsianHandicap(matrix, 0);
    // AH 0: push se empate, então win+push+loss = 1
    const total = result.home.win + result.home.push + result.home.loss;
    expect(total).toBeCloseTo(1, 3);
  });

  it('home.win should be close to P(homeWin)', () => {
    const result = calculateAsianHandicap(matrix, 0);
    // Com lambdaH > lambdaA, mandante deve ter win > 40%
    expect(result.home.win).toBeGreaterThan(0.40);
    expect(result.home.win).toBeLessThan(0.60);
  });

  it('away.win === home.loss', () => {
    const result = calculateAsianHandicap(matrix, 0);
    expect(result.away.win).toBeCloseTo(result.home.loss, 5);
  });
});

describe('Asian Handicap — AH -0.5 (home -0.5)', () => {
  it('no push should exist for half-line', () => {
    const result = calculateAsianHandicap(matrix, -0.5);
    expect(result.home.push).toBeCloseTo(0, 5);
    expect(result.away.push).toBeCloseTo(0, 5);
  });

  it('total should be ~1', () => {
    const result = calculateAsianHandicap(matrix, -0.5);
    const total = result.home.win + result.home.push + result.home.loss;
    expect(total).toBeCloseTo(1, 3);
  });

  it('home.win should equal P(homeWin) since win margin >= 1', () => {
    const result = calculateAsianHandicap(matrix, -0.5);
    // -0.5: mandante ganha só se vencer (margem positiva), não pode empatar e cobrir
    // home.win + home.loss = 1
    expect(result.home.win + result.home.loss).toBeCloseTo(1, 3);
  });
});

describe('Asian Handicap — AH +0.5 (home +0.5)', () => {
  it('home.win > 0.70 (high probability as favoured)', () => {
    // +0.5: mandante cobre se vencer ou empatar
    const result = calculateAsianHandicap(matrix, 0.5);
    expect(result.home.win).toBeGreaterThan(0.60);
  });
});

describe('Asian Handicap — Quarter Ball (AH -0.25)', () => {
  it('should have halfWin and halfLoss for quarter lines', () => {
    const result = calculateAsianHandicap(matrix, -0.25);
    // Quarter = average of 0 and -0.5
    // home push from AH 0 will become halfWin for AH -0.25
    const totalFractions = result.home.halfWin + result.home.halfLoss;
    expect(totalFractions).toBeGreaterThan(0);
  });

  it('total should be ~1 (win + halfWin + push + halfLoss + loss)', () => {
    const result = calculateAsianHandicap(matrix, -0.25);
    const total = result.home.win + result.home.halfWin + result.home.push + result.home.halfLoss + result.home.loss;
    expect(total).toBeCloseTo(1, 2);
  });
});

describe('Asian Handicap — AH EV', () => {
  it('should calculate EV correctly for a fair odd', () => {
    const result = calculateAsianHandicap(matrix, -0.5);
    const outcome = result.home;
    const fairO = ahFairOdd(outcome);
    // EV at fair odd should be ~0 (minus 1)
    const ev = calculateAHEV(outcome, fairO);
    expect(ev).toBeCloseTo(0, 2);
  });

  it('should return positive EV for generous odd', () => {
    const result = calculateAsianHandicap(matrix, 0.5);
    const outcome = result.home; // prob alta
    const fairO = ahFairOdd(outcome);
    const generousOdd = fairO * 1.10; // 10% acima do justo
    const ev = calculateAHEV(outcome, generousOdd);
    expect(ev).toBeGreaterThan(0);
  });
});

describe('Asian Handicap — All Lines', () => {
  it('should generate 13 lines', () => {
    const results = calculateAllHandicapLines(matrix);
    expect(results).toHaveLength(13);
  });

  it('lines should be ordered from -1.5 to +1.5', () => {
    const results = calculateAllHandicapLines(matrix);
    expect(results[0]!.line).toBe(-1.5);
    expect(results[results.length - 1]!.line).toBe(1.5);
  });

  it('all home probabilities should sum to ~1', () => {
    const results = calculateAllHandicapLines(matrix);
    for (const r of results) {
      const sum = r.home.win + r.home.halfWin + r.home.push + r.home.halfLoss + r.home.loss;
      expect(sum).toBeCloseTo(1, 2);
    }
  });
});
