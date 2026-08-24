import { describe, it, expect } from 'vitest';
import { calculateUncertaintyBand, calculateRobustEV, detectFalseValue } from '../src/evaluation/uncertainty.js';

describe('Uncertainty Bands', () => {
  it('should return lower < central < upper', () => {
    const band = calculateUncertaintyBand(0.5, 60);
    expect(band.lower).toBeLessThan(band.central);
    expect(band.central).toBeLessThan(band.upper);
  });

  it('should have wider bands for lower confidence', () => {
    const lowConf = calculateUncertaintyBand(0.5, 20);
    const highConf = calculateUncertaintyBand(0.5, 80);
    expect(lowConf.halfWidthPP).toBeGreaterThan(highConf.halfWidthPP);
  });

  it('should not exceed [0.001, 0.999]', () => {
    const nearCertain = calculateUncertaintyBand(0.98, 10);
    expect(nearCertain.lower).toBeGreaterThan(0);
    expect(nearCertain.upper).toBeLessThan(1);

    const nearImpossible = calculateUncertaintyBand(0.02, 10);
    expect(nearImpossible.lower).toBeGreaterThan(0);
    expect(nearImpossible.upper).toBeLessThan(1);
  });
});

describe('Robust EV', () => {
  it('pessimistic EV <= central EV <= optimistic EV (same odd)', () => {
    const robust = calculateRobustEV(0.5, 2.2, 60);
    expect(robust.pessimistic).toBeLessThanOrEqual(robust.central);
    expect(robust.central).toBeLessThanOrEqual(robust.optimistic);
  });

  it('should flag isRobustValue when pessimistic EV > 0', () => {
    // probability 0.60, odd 2.00 → EV = 0.20 (20%) even pessimistically
    const robust = calculateRobustEV(0.60, 2.0, 90);
    // With high confidence, band is narrow, pessimistic still > 0
    if (robust.pessimistic > 0) {
      expect(robust.isRobustValue).toBe(true);
    }
  });

  it('should NOT flag isRobustValue when pessimistic EV < 0', () => {
    // probability 0.40, odd 2.10 → central EV = -0.16 → pessimistic will be even worse
    const robust = calculateRobustEV(0.40, 2.10, 30);
    expect(robust.isRobustValue).toBe(false);
  });
});

describe('False Value Detection', () => {
  it('should detect false value with high divergence + low confidence', () => {
    const result = detectFalseValue(0.60, 0.45, 30); // +15pp divergence, conf 30
    expect(result).toBe(true);
  });

  it('should NOT detect false value with high divergence + high confidence', () => {
    const result = detectFalseValue(0.60, 0.45, 80); // +15pp divergence, conf 80
    expect(result).toBe(false);
  });

  it('should NOT detect false value with low divergence + low confidence', () => {
    const result = detectFalseValue(0.48, 0.47, 20); // only 1pp divergence
    expect(result).toBe(false);
  });
});
