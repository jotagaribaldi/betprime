// ============================================================
// BetPrime — Statistics Package Entry Point
// ============================================================
export { DEFAULT_CONFIG } from './types.js';
// Models
export { poissonPMF, poissonDistribution, generateScoreMatrix, normalizeMatrix, matrixSum, factorial } from './models/poisson.js';
export { calculateLambdas } from './models/lambda-calculator.js';
// Markets
export { calculateMatchResult } from './markets/match-result.js';
export { calculateOverUnder, calculateGoalsDistribution } from './markets/over-under.js';
export { calculateBTTS } from './markets/btts.js';
export { calculateDoubleChance } from './markets/double-chance.js';
export { calculateExactScores } from './markets/exact-score.js';
// Odds
export { impliedProbability, probabilityToOdd, impliedProbabilities } from './odds/implied-prob.js';
export { removeOverround, calculateOverround } from './odds/overround.js';
export { fairOdd, compareFairOdd } from './odds/fair-odds.js';
export { calculateConsensus, marketConsensusWithoutMargin } from './odds/consensus.js';
// Evaluation
export { calculateEV, evCategoryLabel, evExplanation, DEFAULT_EV_THRESHOLDS } from './evaluation/ev.js';
export { calculateValueEdge, DEFAULT_EDGE_THRESHOLDS } from './evaluation/value-edge.js';
export { calculateKelly, DEFAULT_BANKROLL_CONFIG } from './evaluation/kelly.js';
export { calculateValueScore, rankMarkets, assessRisk, DEFAULT_SCORE_WEIGHTS } from './evaluation/ranking.js';
// Engine
export { runAnalysis } from './engine.js';
//# sourceMappingURL=index.js.map