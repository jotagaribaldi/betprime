import type { MatchResultProbs, DoubleChanceProbs } from '../types.js';
/**
 * Calcula Dupla Chance a partir das probabilidades 1X2.
 * 1X = P(Home) + P(Draw)
 * X2 = P(Draw) + P(Away)
 * 12 = P(Home) + P(Away)
 */
export declare function calculateDoubleChance(matchResult: MatchResultProbs): DoubleChanceProbs;
//# sourceMappingURL=double-chance.d.ts.map