// ============================================================
// BetPrime — Double Chance Market
// ============================================================

import type { MatchResultProbs, DoubleChanceProbs } from '../types.js';

/**
 * Calcula Dupla Chance a partir das probabilidades 1X2.
 * 1X = P(Home) + P(Draw)
 * X2 = P(Draw) + P(Away)
 * 12 = P(Home) + P(Away)
 */
export function calculateDoubleChance(matchResult: MatchResultProbs): DoubleChanceProbs {
  return {
    homeOrDraw: matchResult.homeWin + matchResult.draw,
    awayOrDraw: matchResult.draw + matchResult.awayWin,
    homeOrAway: matchResult.homeWin + matchResult.awayWin,
  };
}
