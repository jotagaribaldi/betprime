// ============================================================
// BetPrime — Statistics Package Entry Point
// ============================================================

// Types
export type {
  GameRecord, H2HRecord, AbsenceImpact, AbsenceReason, Absence,
  TeamData, H2HData, AnalysisConfig, LambdaResult, LambdaBreakdown,
  ScoreMatrix, MatchResultProbs, DoubleChanceProbs, OverUnderProb,
  BTTSProbs, ExactScoreProb, GoalsDistribution, MarketProbabilities,
  AnalysisResult,
  BrierScoreResult, LogLossResult, CLVResult,
  BacktestRecordInput, BacktestSummary, CalibrationResult,
} from './types.js';

export { DEFAULT_CONFIG } from './types.js';

// Models
export { poissonPMF, poissonDistribution, generateScoreMatrix, normalizeMatrix, matrixSum, factorial } from './models/poisson.js';
export { calculateLambdas } from './models/lambda-calculator.js';

// Fase 3 — Modelos
export { applyDixonColes, dixonColesDeviation } from './models/dixon-coles.js';
export { calculateModelConfidence } from './models/confidence.js';
export type { ConfidenceResult } from './models/confidence.js';
export { calculateHybridModel } from './models/hybrid.js';
export type {
  MarketOddsInput,
  HybridProbResult,
  Hybrid1X2Result,
  HybridOUResult,
  HybridBTTSResult,
  HybridModelResult,
  MarketProbPair,
} from './models/hybrid.js';

// Fase 4 — Novos Modelos
export { runMonteCarlo } from './models/monte-carlo.js';
export type { MonteCarloResult } from './models/monte-carlo.js';

// Markets
export { calculateMatchResult } from './markets/match-result.js';
export { calculateOverUnder, calculateGoalsDistribution } from './markets/over-under.js';
export { calculateBTTS } from './markets/btts.js';
export { calculateDoubleChance } from './markets/double-chance.js';
export { calculateExactScores } from './markets/exact-score.js';

// Fase 4 — Handicap Asiático
export {
  calculateAsianHandicap,
  calculateAllHandicapLines,
  calculateAHEV,
  ahFairOdd,
} from './markets/asian-handicap.js';
export type { AsianHandicapResult, AHOutcome, AHLine } from './markets/asian-handicap.js';

// Odds
export { impliedProbability, probabilityToOdd, impliedProbabilities } from './odds/implied-prob.js';
export { removeOverround, calculateOverround } from './odds/overround.js';
export type { OverroundResult } from './odds/overround.js';
export { fairOdd, compareFairOdd } from './odds/fair-odds.js';
export type { FairOddComparison } from './odds/fair-odds.js';
export { calculateConsensus, marketConsensusWithoutMargin } from './odds/consensus.js';
export type { BookmakerOdd, ConsensusResult } from './odds/consensus.js';

// Evaluation
export { calculateEV, evCategoryLabel, evExplanation, DEFAULT_EV_THRESHOLDS } from './evaluation/ev.js';
export type { EVResult, EVCategory, EVThresholds } from './evaluation/ev.js';
export { calculateValueEdge, DEFAULT_EDGE_THRESHOLDS } from './evaluation/value-edge.js';
export type { ValueEdgeResult, EdgeThresholds } from './evaluation/value-edge.js';
export { calculateKelly, DEFAULT_BANKROLL_CONFIG } from './evaluation/kelly.js';
export type { KellyResult, BankrollConfig } from './evaluation/kelly.js';
export { calculateValueScore, rankMarkets, assessRisk, DEFAULT_SCORE_WEIGHTS } from './evaluation/ranking.js';
export type { RankedMarket, ScoreWeights, MarketEvaluation } from './evaluation/ranking.js';

// Fase 3 — Avaliação
export {
  calculateUncertaintyBand,
  calculateRobustEV,
  detectFalseValue,
} from './evaluation/uncertainty.js';
export type { UncertaintyBand, RobustEV } from './evaluation/uncertainty.js';

// Fase 4 — Avaliação
export {
  calculateMarketCorrelation,
  calculateAllCorrelations,
  jointProbability,
} from './evaluation/correlation.js';
export type { MarketCorrelation } from './evaluation/correlation.js';

export { calculateDivergence } from './evaluation/divergence.js';
export type { DivergenceReport, MarketDivergence } from './evaluation/divergence.js';

// Fase 4 — Bilhetes
export { generateTickets } from './tickets/ticket-generator.js';
export type {
  GeneratedTicket,
  TicketBet,
  TicketProfile,
  TicketOdds,
} from './tickets/ticket-generator.js';

// Engine
export { runAnalysis } from './engine.js';
export type { AnalysisOptions } from './engine.js';

// Fase 5 — Backtesting, Calibração, Brier Score, Log Loss, CLV
export { calculateBrierScore, calculateMultiClassBrierScore } from './backtesting/brier-score.js';
export type { BinaryPrediction, MultiClassPrediction } from './backtesting/brier-score.js';

export { calculateLogLoss } from './backtesting/log-loss.js';
export type { BinaryLogLossInput } from './backtesting/log-loss.js';

export { calculateCLV, calculatePortfolioCLV } from './backtesting/clv.js';

export { runBacktest } from './backtesting/backtest-engine.js';

export { optimizeModelWeights } from './calibration/auto-calibration.js';
export type { HistoricalMatchForCalibration } from './calibration/auto-calibration.js';

