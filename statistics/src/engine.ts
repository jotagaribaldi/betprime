// ============================================================
// BetPrime — Analysis Engine
// Orquestra todo o fluxo de cálculo estatístico
// ============================================================

import type {
  TeamData, H2HData, AnalysisConfig, AnalysisResult,
  MarketProbabilities, DEFAULT_CONFIG,
} from './types.js';
import { calculateLambdas } from './models/lambda-calculator.js';
import { generateScoreMatrix } from './models/poisson.js';
import { calculateMatchResult } from './markets/match-result.js';
import { calculateOverUnder, calculateGoalsDistribution } from './markets/over-under.js';
import { calculateBTTS } from './markets/btts.js';
import { calculateDoubleChance } from './markets/double-chance.js';
import { calculateExactScores } from './markets/exact-score.js';

/**
 * Executa análise completa de uma partida.
 * Segue o fluxo: Dados -> Lambda -> Matriz -> Mercados
 */
export function runAnalysis(
  homeTeam: TeamData,
  awayTeam: TeamData,
  h2h: H2HData | null,
  config: AnalysisConfig,
  matchInfo: { date: string; competition: string; stadium: string }
): AnalysisResult {
  // 1. Calcular lambdas
  const lambdas = calculateLambdas(homeTeam, awayTeam, h2h, config);

  // 2. Gerar matriz de placares (Poisson)
  const scoreMatrix = generateScoreMatrix(
    lambdas.lambdaHome,
    lambdas.lambdaAway,
    config.maxGoals
  );

  // 3. Calcular todos os mercados a partir da matriz
  const matchResult = calculateMatchResult(scoreMatrix);
  const overUnder = calculateOverUnder(scoreMatrix);
  const btts = calculateBTTS(scoreMatrix);
  const doubleChance = calculateDoubleChance(matchResult);
  const exactScores = calculateExactScores(scoreMatrix);
  const goalsDistribution = calculateGoalsDistribution(scoreMatrix);

  const markets: MarketProbabilities = {
    matchResult,
    doubleChance,
    overUnder,
    btts,
    exactScores,
    goalsDistribution,
  };

  return {
    id: crypto.randomUUID?.() ?? Date.now().toString(),
    homeTeam: homeTeam.name,
    awayTeam: awayTeam.name,
    matchDate: matchInfo.date,
    competition: matchInfo.competition,
    stadium: matchInfo.stadium,
    lambdas,
    scoreMatrix,
    markets,
    config,
    createdAt: new Date().toISOString(),
  };
}
