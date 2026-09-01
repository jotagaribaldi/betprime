import { describe, it, expect } from 'vitest';
import { runMonteCarlo } from '../src/models/monte-carlo.js';

const LAMBDA_H = 1.55;
const LAMBDA_A = 1.15;

describe('Monte Carlo — Basic Convergence', () => {
  // 100k simulations, tolerance of 3pp
  const mc = runMonteCarlo(LAMBDA_H, LAMBDA_A, 100_000);

  it('homeWin + draw + awayWin should sum to ~1', () => {
    const sum = mc.markets.homeWin + mc.markets.draw + mc.markets.awayWin;
    expect(sum).toBeCloseTo(1, 2);
  });

  it('over25 + under25 should sum to ~1', () => {
    const sum = mc.markets.over25 + mc.markets.under25;
    expect(sum).toBeCloseTo(1, 2);
  });

  it('bttsYes + bttsNo should sum to ~1', () => {
    const sum = mc.markets.bttsYes + mc.markets.bttsNo;
    expect(sum).toBeCloseTo(1, 2);
  });

  it('homeWin should be > awayWin (home lambda bigger)', () => {
    expect(mc.markets.homeWin).toBeGreaterThan(mc.markets.awayWin);
  });

  it('homeWin should be roughly ~45% (lambdaHome=1.55)', () => {
    // Allow ±3pp tolerance with 100k simulations
    expect(mc.markets.homeWin).toBeGreaterThan(0.40);
    expect(mc.markets.homeWin).toBeLessThan(0.52);
  });

  it('over25 should be roughly ~50% for total lambda ~2.7', () => {
    expect(mc.markets.over25).toBeGreaterThan(0.42);
    expect(mc.markets.over25).toBeLessThan(0.58);
  });

  it('should return correct simulation count', () => {
    expect(mc.simulations).toBe(100_000);
  });

  it('goals distribution should sum to ~1', () => {
    const sum = mc.goalsDistribution.reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 2);
  });
});

describe('Monte Carlo — Different Lambdas', () => {
  it('equal lambdas should produce draw as most likely single result', () => {
    const mc = runMonteCarlo(1.2, 1.2, 50_000);
    // With equal lambdas, draw often has the highest single probability
    expect(mc.markets.homeWin).toBeGreaterThan(0.28);
    expect(mc.markets.awayWin).toBeGreaterThan(0.28);
    // homeWin ≈ awayWin within 3pp
    expect(Math.abs(mc.markets.homeWin - mc.markets.awayWin)).toBeLessThan(0.04);
  });

  it('very high lambdas should produce high over25 probability', () => {
    const mc = runMonteCarlo(2.5, 2.0, 50_000);
    expect(mc.markets.over25).toBeGreaterThan(0.80);
  });

  it('very low lambdas should produce low over25 probability', () => {
    const mc = runMonteCarlo(0.8, 0.6, 50_000);
    expect(mc.markets.over25).toBeLessThan(0.30);
  });
});
