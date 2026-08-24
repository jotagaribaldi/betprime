// ============================================================
// BetPrime — Analysis Engine v2 (Fase 3)
// Orquestra o fluxo completo de cálculo estatístico:
// Poisson → Dixon-Coles → Mercados → Confiança → Híbrido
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
import { calculateMatchResult } from './markets/match-result.js';
import { calculateOverUnder, calculateGoalsDistribution } from './markets/over-under.js';
import { calculateBTTS } from './markets/btts.js';
import { calculateDoubleChance } from './markets/double-chance.js';
import { calculateExactScores } from './markets/exact-score.js';

/** Opções avançadas para o motor de análise (Fase 3) */
export interface AnalysisOptions {
  /** Odds de mercado para calibração do modelo híbrido */
  marketOdds?: MarketOddsInput;
  /** Usar correção Dixon-Coles (default: true) */
  useDixonColes?: boolean;
  /** Parâmetro ρ do Dixon-Coles (default: -0.1) */
  dixonColesRho?: number;
  /** Forçar peso fixo do modelo (0–1); se omitido, calculado automaticamente */
  modelWeightOverride?: number;
}

/**
 * Executa análise completa de uma partida.
 *
 * Fluxo Fase 3:
 * Dados → Lambdas → Poisson → Dixon-Coles → Mercados
 *       → Confiança → Híbrido → Resultado Enriquecido
 *
 * @param homeTeam Dados do mandante
 * @param awayTeam Dados do visitante
 * @param h2h Dados de confrontos diretos (opcional)
 * @param config Configuração da análise
 * @param matchInfo Informações da partida (data, competição, estádio)
 * @param options Opções avançadas Fase 3 (odds de mercado, Dixon-Coles, etc.)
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
  } = options;

  // ── 1. Calcular lambdas ────────────────────────────────────────────────────
  const lambdas = calculateLambdas(homeTeam, awayTeam, h2h, config);

  // ── 2. Gerar matriz de placares (Poisson puro) ─────────────────────────────
  const poissonMatrix = generateScoreMatrix(
    lambdas.lambdaHome,
    lambdas.lambdaAway,
    config.maxGoals
  );

  // ── 3. Aplicar correção Dixon-Coles ────────────────────────────────────────
  let activeMatrix = poissonMatrix;
  let dcDeviation: AnalysisResult['dixonColesDeviation'] | undefined;
  let dcMatrix: AnalysisResult['dcScoreMatrix'] | undefined;

  if (useDixonColes) {
    const corrected = applyDixonColes(
      poissonMatrix,
      lambdas.lambdaHome,
      lambdas.lambdaAway,
      dixonColesRho
    );
    dcMatrix = corrected;
    dcDeviation = dixonColesDeviation(poissonMatrix, corrected);
    activeMatrix = corrected; // Motor usa matriz corrigida como principal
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

    // Atualiza as probabilidades do 1X2 com os valores híbridos
    // (usado pelo ranking na OddsEvaluation.tsx)
    markets.matchResult = {
      homeWin: hybridResult.matchResult.homeWin.hybridProb,
      draw: hybridResult.matchResult.draw.hybridProb,
      awayWin: hybridResult.matchResult.awayWin.hybridProb,
    };

    // Atualiza Over/Under 2.5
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

    // Atualiza BTTS
    markets.btts = {
      yes: hybridResult.btts.yes.hybridProb,
      no: hybridResult.btts.no.hybridProb,
    };

    // Recalcula Dupla Chance com base no 1X2 híbrido
    markets.doubleChance = calculateDoubleChance(markets.matchResult);
  }

  // ── 7. Montar resultado ────────────────────────────────────────────────────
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
    modelConfidence: confidence.score,
    modelConfidenceLabel: confidence.label,
    hybridWeights,
    marketOddsUsed,
    dixonColesDeviation: dcDeviation,
  };
}
