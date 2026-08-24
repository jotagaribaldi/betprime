// ============================================================
// BetPrime — Modelo Híbrido Poisson × Mercado
// Combina probabilidade do modelo próprio com consenso de mercado
// Firststeps.md — seção 17: Calibração do Modelo
// ============================================================

/**
 * Probabilidades de um mercado (1X2, O/U, BTTS) do ponto de
 * vista do modelo e do mercado.
 */
export interface MarketProbPair {
  /** Probabilidade estimada pelo modelo Poisson */
  modelProb: number;
  /** Probabilidade implícita do mercado (sem margem) */
  marketProb: number;
}

/**
 * Resultado da probabilidade híbrida para um desfecho.
 */
export interface HybridProbResult {
  /** Probabilidade final híbrida */
  hybridProb: number;
  /** Probabilidade do modelo (Poisson) */
  modelProb: number;
  /** Probabilidade do mercado (sem margem) */
  marketProb: number;
  /** Diferença em pontos percentuais (modelo - mercado) */
  divergencePP: number;
  /** Peso efetivo do modelo usado (0–1) */
  modelWeight: number;
  /** Peso efetivo do mercado usado (0–1) */
  marketWeight: number;
}

/**
 * Conjunto de probabilidades híbridas para o 1X2.
 */
export interface Hybrid1X2Result {
  homeWin: HybridProbResult;
  draw: HybridProbResult;
  awayWin: HybridProbResult;
}

/**
 * Conjunto de probabilidades híbridas para Over/Under.
 */
export interface HybridOUResult {
  line: number;
  over: HybridProbResult;
  under: HybridProbResult;
}

/**
 * Conjunto de probabilidades híbridas para BTTS.
 */
export interface HybridBTTSResult {
  yes: HybridProbResult;
  no: HybridProbResult;
}

/**
 * Resultados completos do modelo híbrido.
 */
export interface HybridModelResult {
  matchResult: Hybrid1X2Result;
  overUnder25: HybridOUResult;
  btts: HybridBTTSResult;
  /** Peso usado para o modelo (0–1) */
  modelWeight: number;
  /** Peso usado para o mercado (0–1) */
  marketWeight: number;
}

/**
 * Odds de entrada fornecidas pelo usuário (para calcular prob. implícita sem margem).
 */
export interface MarketOddsInput {
  /** 1X2 */
  home?: number;
  draw?: number;
  away?: number;
  /** Over/Under 2.5 */
  over25?: number;
  under25?: number;
  /** BTTS */
  bttsYes?: number;
  bttsNo?: number;
}

/**
 * Calcula a probabilidade híbrida para um único desfecho.
 *
 * prob_final = w_model × prob_modelo + w_market × prob_mercado
 *
 * @param modelProb Probabilidade do modelo Poisson (0–1)
 * @param marketProb Probabilidade implícita do mercado, SEM margem (0–1)
 * @param modelWeight Peso do modelo (0–1)
 */
function blendProbability(
  modelProb: number,
  marketProb: number,
  modelWeight: number
): HybridProbResult {
  const marketWeight = 1 - modelWeight;
  const hybridProb = modelWeight * modelProb + marketWeight * marketProb;
  const divergencePP = (modelProb - marketProb) * 100;

  return {
    hybridProb: Math.max(0.001, Math.min(0.999, hybridProb)),
    modelProb,
    marketProb,
    divergencePP,
    modelWeight,
    marketWeight,
  };
}

/**
 * Remove a margem de um conjunto de odds mutuamente exclusivas.
 * Retorna as probabilidades normalizadas (sem overround).
 */
function removeMarginFromOdds(odds: number[]): number[] {
  const raws = odds.map(o => (o > 1 ? 1 / o : 0));
  const total = raws.reduce((s, v) => s + v, 0);
  if (total <= 0) return raws;
  return raws.map(r => r / total);
}

/**
 * Remove a margem de um par Over/Under.
 */
function removeOUMargin(overOdd: number, underOdd: number): [number, number] {
  const [over, under] = removeMarginFromOdds([overOdd, underOdd]);
  return [over, under];
}

/**
 * Calcula o modelo híbrido combinando Poisson com odds de mercado.
 *
 * Se as odds de um mercado não forem fornecidas, retorna as probabilidades
 * puras do modelo (sem blending para aquele mercado).
 *
 * @param poissonProbs Probabilidades calculadas pelo motor Poisson
 * @param marketOdds Odds do mercado inseridas pelo usuário
 * @param modelWeight Peso do modelo (0–1); default: calculado via Confidence
 */
export function calculateHybridModel(
  poissonProbs: {
    homeWin: number;
    draw: number;
    awayWin: number;
    over25: number;
    under25: number;
    bttsYes: number;
    bttsNo: number;
  },
  marketOdds: MarketOddsInput,
  modelWeight: number
): HybridModelResult {
  const marketWeight = 1 - modelWeight;

  // ── 1X2 ──────────────────────────────────────────────────────────────────────
  let homeWin: HybridProbResult;
  let draw: HybridProbResult;
  let awayWin: HybridProbResult;

  if (marketOdds.home && marketOdds.draw && marketOdds.away &&
      marketOdds.home > 1 && marketOdds.draw > 1 && marketOdds.away > 1) {
    const [mHome, mDraw, mAway] = removeMarginFromOdds([
      marketOdds.home, marketOdds.draw, marketOdds.away
    ]);
    homeWin = blendProbability(poissonProbs.homeWin, mHome, modelWeight);
    draw    = blendProbability(poissonProbs.draw, mDraw, modelWeight);
    awayWin = blendProbability(poissonProbs.awayWin, mAway, modelWeight);
  } else {
    // Sem odds de mercado → usa modelo puro
    homeWin = blendProbability(poissonProbs.homeWin, poissonProbs.homeWin, 1);
    draw    = blendProbability(poissonProbs.draw, poissonProbs.draw, 1);
    awayWin = blendProbability(poissonProbs.awayWin, poissonProbs.awayWin, 1);
  }

  // ── Over/Under 2.5 ───────────────────────────────────────────────────────────
  let over25: HybridProbResult;
  let under25: HybridProbResult;

  if (marketOdds.over25 && marketOdds.under25 &&
      marketOdds.over25 > 1 && marketOdds.under25 > 1) {
    const [mOver, mUnder] = removeOUMargin(marketOdds.over25, marketOdds.under25);
    over25  = blendProbability(poissonProbs.over25, mOver, modelWeight);
    under25 = blendProbability(poissonProbs.under25, mUnder, modelWeight);
  } else {
    over25  = blendProbability(poissonProbs.over25, poissonProbs.over25, 1);
    under25 = blendProbability(poissonProbs.under25, poissonProbs.under25, 1);
  }

  // ── BTTS ─────────────────────────────────────────────────────────────────────
  let bttsYes: HybridProbResult;
  let bttsNo: HybridProbResult;

  if (marketOdds.bttsYes && marketOdds.bttsNo &&
      marketOdds.bttsYes > 1 && marketOdds.bttsNo > 1) {
    const [mYes, mNo] = removeOUMargin(marketOdds.bttsYes, marketOdds.bttsNo);
    bttsYes = blendProbability(poissonProbs.bttsYes, mYes, modelWeight);
    bttsNo  = blendProbability(poissonProbs.bttsNo, mNo, modelWeight);
  } else {
    bttsYes = blendProbability(poissonProbs.bttsYes, poissonProbs.bttsYes, 1);
    bttsNo  = blendProbability(poissonProbs.bttsNo, poissonProbs.bttsNo, 1);
  }

  return {
    matchResult: { homeWin, draw, awayWin },
    overUnder25: { line: 2.5, over: over25, under: under25 },
    btts: { yes: bttsYes, no: bttsNo },
    modelWeight,
    marketWeight,
  };
}
