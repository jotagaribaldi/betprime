// ============================================================
// BetPrime — Analysis Engine v2 (Fase 4)
// Orquestra o fluxo completo de cálculo estatístico:
// Poisson → Dixon-Coles → Mercados → Confiança → Híbrido
// → Monte Carlo → Divergência → Handicap Asiático → Bilhetes
// ============================================================

import type {
  TeamData, H2HData, AnalysisConfig, AnalysisResult,
  MarketProbabilities,
} from './types.js';
import { calculateLambdas } from './models/lambda-calculator.js';
import { generateScoreMatrix } from './models/poisson.js';
import { applyDixonColes, dixonColesDeviation } from './models/dixon-coles.js';
import { calculateModelConfidence } from './models/confidence.js';
import type { MarketOddsInput } from './models/hybrid.js';
import { calculateHybridModel } from './models/hybrid.js';
import { runMonteCarlo } from './models/monte-carlo.js';
import { calculateMatchResult } from './markets/match-result.js';
import { calculateOverUnder, calculateGoalsDistribution } from './markets/over-under.js';
import { calculateBTTS } from './markets/btts.js';
import { calculateDoubleChance } from './markets/double-chance.js';
import { calculateExactScores } from './markets/exact-score.js';
import { calculateAllHandicapLines } from './markets/asian-handicap.js';
import { calculateDivergence } from './evaluation/divergence.js';
import { calculateAllCorrelations } from './evaluation/correlation.js';
import type { TicketOdds } from './tickets/ticket-generator.js';
import { generateTickets } from './tickets/ticket-generator.js';

/** Opções avançadas para o motor de análise */
export interface AnalysisOptions {
  /** Odds de mercado para calibração do modelo híbrido */
  marketOdds?: MarketOddsInput;
  /** Usar correção Dixon-Coles (default: true) */
  useDixonColes?: boolean;
  /** Parâmetro ρ do Dixon-Coles (default: -0.1) */
  dixonColesRho?: number;
  /** Forçar peso fixo do modelo (0–1); se omitido, calculado automaticamente */
  modelWeightOverride?: number;
  /** Fase 4: Executar simulação Monte Carlo (default: true) */
  runMonteCarlo?: boolean;
  /** Fase 4: Número de simulações Monte Carlo (default: 100_000) */
  monteCarloSimulations?: number;
  /** Fase 4: Odds para o gerador de bilhetes */
  ticketOdds?: TicketOdds;
  /** Fase 4: Incluir linhas de Handicap Asiático (default: true) */
  includeAsianHandicap?: boolean;
}

/**
 * Executa análise completa de uma partida.
 *
 * Fluxo Fase 4:
 * Dados → Lambdas → Poisson → Dixon-Coles → Mercados
 *       → Confiança → Híbrido → Monte Carlo → Divergência
 *       → Handicap Asiático → Correlações → Bilhetes → Resultado
 */
export function runAnalysis(
  homeTeam: TeamData,
  awayTeam: TeamData,
  h2h: H2HData | null,
  config: AnalysisConfig,
  matchInfo: { date: string; competition: string; stadium: string },
  options: AnalysisOptions = {}
): AnalysisResult {
  const {
    marketOdds,
    useDixonColes = true,
    dixonColesRho = -0.1,
    modelWeightOverride,
    runMonteCarlo: doMC = true,
    monteCarloSimulations = 100_000,
    ticketOdds,
    includeAsianHandicap = true,
  } = options;

  // ── 1. Calcular lambdas ────────────────────────────────────────────────────
  const lambdas = calculateLambdas(homeTeam, awayTeam, h2h, config);

  // ── 2. Gerar matriz de placares (Poisson puro) ─────────────────────────────
  const poissonMatrix = generateScoreMatrix(
    lambdas.lambdaHome,
    lambdas.lambdaAway,
    config.maxGoals
  );

  // Mercados Poisson puro (para comparação na divergência)
  const poissonMatchResult = calculateMatchResult(poissonMatrix);
  const poissonOverUnder = calculateOverUnder(poissonMatrix);
  const poissonBTTS = calculateBTTS(poissonMatrix);

  // ── 3. Aplicar correção Dixon-Coles ────────────────────────────────────────
  let activeMatrix = poissonMatrix;
  let dcDeviation: AnalysisResult['dixonColesDeviation'] | undefined;
  let dcMatrix: AnalysisResult['dcScoreMatrix'] | undefined;

  // Mercados DC (para comparação na divergência)
  let dcMatchResult = poissonMatchResult;
  let dcOverUnder = poissonOverUnder;
  let dcBTTS = poissonBTTS;

  if (useDixonColes) {
    const corrected = applyDixonColes(
      poissonMatrix,
      lambdas.lambdaHome,
      lambdas.lambdaAway,
      dixonColesRho
    );
    dcMatrix = corrected;
    dcDeviation = dixonColesDeviation(poissonMatrix, corrected);
    activeMatrix = corrected;

    dcMatchResult = calculateMatchResult(corrected);
    dcOverUnder = calculateOverUnder(corrected);
    dcBTTS = calculateBTTS(corrected);
  }

  // ── 4. Calcular mercados a partir da matriz ────────────────────────────────
  const matchResult = calculateMatchResult(activeMatrix);
  const overUnder = calculateOverUnder(activeMatrix);
  const btts = calculateBTTS(activeMatrix);
  const doubleChance = calculateDoubleChance(matchResult);
  const exactScores = calculateExactScores(activeMatrix);
  const goalsDistribution = calculateGoalsDistribution(activeMatrix);

  const markets: MarketProbabilities = {
    matchResult,
    doubleChance,
    overUnder,
    btts,
    exactScores,
    goalsDistribution,
  };

  // ── 5. Calcular Confiança do Modelo ────────────────────────────────────────
  const confidence = calculateModelConfidence(homeTeam, awayTeam);
  const effectiveModelWeight = modelWeightOverride ?? confidence.recommendedModelWeight;

  // ── 6. Calcular Modelo Híbrido (se odds disponíveis) ──────────────────────
  let hybridWeights: AnalysisResult['hybridWeights'] | undefined;
  let marketOddsUsed: AnalysisResult['marketOddsUsed'] | undefined;

  if (marketOdds) {
    const ou25 = overUnder.find(ou => ou.line === 2.5);
    const poissonForHybrid = {
      homeWin: matchResult.homeWin,
      draw: matchResult.draw,
      awayWin: matchResult.awayWin,
      over25: ou25?.over ?? 0.5,
      under25: ou25?.under ?? 0.5,
      bttsYes: btts.yes,
      bttsNo: btts.no,
    };

    const hybridResult = calculateHybridModel(
      poissonForHybrid,
      marketOdds,
      effectiveModelWeight
    );

    hybridWeights = {
      model: hybridResult.modelWeight,
      market: hybridResult.marketWeight,
    };
    marketOddsUsed = marketOdds;

    markets.matchResult = {
      homeWin: hybridResult.matchResult.homeWin.hybridProb,
      draw: hybridResult.matchResult.draw.hybridProb,
      awayWin: hybridResult.matchResult.awayWin.hybridProb,
    };

    const newOU = markets.overUnder.map(ou => {
      if (ou.line === 2.5) {
        return {
          ...ou,
          over: hybridResult.overUnder25.over.hybridProb,
          under: hybridResult.overUnder25.under.hybridProb,
        };
      }
      return ou;
    });
    markets.overUnder = newOU;

    markets.btts = {
      yes: hybridResult.btts.yes.hybridProb,
      no: hybridResult.btts.no.hybridProb,
    };

    markets.doubleChance = calculateDoubleChance(markets.matchResult);
  }

  // ── 7. Monte Carlo + Divergência ──────────────────────────────────────────
  let monteCarloResult: AnalysisResult['monteCarloResult'] | undefined;
  let divergenceReport: AnalysisResult['divergenceReport'] | undefined;
  let adjustedConfidence = confidence.score;

  if (doMC) {
    monteCarloResult = runMonteCarlo(
      lambdas.lambdaHome,
      lambdas.lambdaAway,
      monteCarloSimulations
    );

    divergenceReport = calculateDivergence(
      { matchResult: poissonMatchResult, overUnder: poissonOverUnder, btts: poissonBTTS },
      { matchResult: dcMatchResult, overUnder: dcOverUnder, btts: dcBTTS },
      monteCarloResult
    );

    // Aplicar fator de redução de confiança baseado na divergência
    adjustedConfidence = Math.round(
      confidence.score * divergenceReport.confidenceReductionFactor
    );
  }

  // ── 8. Handicap Asiático ───────────────────────────────────────────────────
  if (includeAsianHandicap) {
    markets.asianHandicap = calculateAllHandicapLines(activeMatrix);
  }

  // ── 9. Correlações entre mercados ──────────────────────────────────────────
  const marketCorrelations = calculateAllCorrelations(activeMatrix);

  // ── 10. Gerar Bilhetes ────────────────────────────────────────────────────
  let generatedTickets: AnalysisResult['generatedTickets'] | undefined;
  if (ticketOdds && Object.keys(ticketOdds).length > 0) {
    generatedTickets = generateTickets(
      activeMatrix,
      markets.matchResult,
      markets.overUnder,
      markets.btts,
      ticketOdds,
      adjustedConfidence
    );
  }

  // ── 11. Montar resultado ───────────────────────────────────────────────────
  return {
    id: crypto.randomUUID?.() ?? Date.now().toString(),
    homeTeam: homeTeam.name,
    awayTeam: awayTeam.name,
    matchDate: matchInfo.date,
    competition: matchInfo.competition,
    stadium: matchInfo.stadium,
    lambdas,
    scoreMatrix: poissonMatrix,
    dcScoreMatrix: dcMatrix,
    markets,
    config,
    createdAt: new Date().toISOString(),

    // Fase 3
    modelConfidence: adjustedConfidence,
    modelConfidenceLabel: confidence.label,
    hybridWeights,
    marketOddsUsed,
    dixonColesDeviation: dcDeviation,

    // Fase 4
    monteCarloResult,
    divergenceReport,
    generatedTickets,
    marketCorrelations,
  };
}
