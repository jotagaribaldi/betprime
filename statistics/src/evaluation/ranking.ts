// ============================================================
// BetPrime — Ranking e VALUE SCORE
// Ranqueamento final dos mercados com score composto
// ============================================================

import type { EVCategory } from './ev.js';

/** Item ranqueado */
export interface RankedMarket {
  rank: number;
  marketName: string;
  marketLabel: string;
  odd: number;
  probability: number;
  fairOdd: number;
  ev: number;
  evPercent: number;
  evCategory: EVCategory;
  valueEdgePP: number;
  score: number;
  riskLevel: 'low' | 'medium' | 'high';
  bookmaker?: string;
}

/** Pesos configuráveis do VALUE SCORE */
export interface ScoreWeights {
  ev: number;           // default 0.40
  confidence: number;   // default 0.20
  robustness: number;   // default 0.15
  dataQuality: number;  // default 0.10
  consensus: number;    // default 0.10
  risk: number;         // default 0.05
}

export const DEFAULT_SCORE_WEIGHTS: ScoreWeights = {
  ev: 0.40,
  confidence: 0.20,
  robustness: 0.15,
  dataQuality: 0.10,
  consensus: 0.10,
  risk: 0.05,
};

/** Dados de entrada para ranquear um mercado */
export interface MarketEvaluation {
  marketName: string;
  marketLabel: string;
  modelProbability: number;
  marketProbability: number;
  odd: number;
  bookmaker?: string;
  /** 0-100 confiança do modelo */
  modelConfidence?: number;
  /** Número de jogos na amostra */
  sampleSize?: number;
}

/**
 * Calcula o VALUE SCORE composto para um mercado.
 *
 * SCORE = 40% EV + 20% confiança + 15% robustez
 *       + 10% qualidade dados + 10% vantagem consenso + 5% risco
 *
 * Escala: 0-100
 */
export function calculateValueScore(
  eval_: MarketEvaluation,
  weights: ScoreWeights = DEFAULT_SCORE_WEIGHTS
): number {
  const ev = (eval_.modelProbability * eval_.odd) - 1;
  const fairOdd = 1 / eval_.modelProbability;
  const valueEdge = eval_.modelProbability - eval_.marketProbability;

  // Componente EV (normalizado 0-100, cap em 20% EV)
  const evScore = Math.min(Math.max(ev * 100 / 20, 0), 1) * 100;

  // Componente Confiança (baseado em confiança do modelo)
  const confidenceScore = eval_.modelConfidence ?? 60;

  // Componente Robustez (baseado em divergência modelo/mercado — menor divergência = mais robusto)
  const divergence = Math.abs(eval_.modelProbability - eval_.marketProbability);
  const robustnessScore = Math.max(0, 100 - divergence * 500); // penaliza divergência alta

  // Componente Qualidade dos Dados (baseado em tamanho da amostra)
  const sampleSize = eval_.sampleSize ?? 10;
  const dataQualityScore = Math.min(sampleSize / 30, 1) * 100;

  // Componente Consenso (se modelo concorda com tendência do mercado)
  const consensusScore = valueEdge > 0 ? Math.min(valueEdge * 1000, 100) : 0;

  // Componente Risco (menor odd = menor risco; higher prob = lower risk)
  const riskScore = Math.min(eval_.modelProbability * 100, 100);

  const totalScore =
    weights.ev * evScore +
    weights.confidence * confidenceScore +
    weights.robustness * robustnessScore +
    weights.dataQuality * dataQualityScore +
    weights.consensus * consensusScore +
    weights.risk * riskScore;

  return Math.max(0, Math.min(100, totalScore));
}

/**
 * Determina o nível de risco de um mercado.
 */
export function assessRisk(probability: number): 'low' | 'medium' | 'high' {
  if (probability >= 0.55) return 'low';
  if (probability >= 0.35) return 'medium';
  return 'high';
}

/**
 * Ranqueia uma lista de mercados avaliados, ordenando por VALUE SCORE.
 */
export function rankMarkets(
  evaluations: MarketEvaluation[],
  weights: ScoreWeights = DEFAULT_SCORE_WEIGHTS
): RankedMarket[] {
  const ranked: RankedMarket[] = evaluations.map(eval_ => {
    const ev = (eval_.modelProbability * eval_.odd) - 1;
    const evPercent = ev * 100;
    const fairOdd = 1 / eval_.modelProbability;
    const valueEdgePP = eval_.modelProbability - eval_.marketProbability;
    const score = calculateValueScore(eval_, weights);

    let evCategory: EVCategory;
    if (ev >= 0.08) evCategory = 'STRONG_VALUE';
    else if (ev >= 0.04) evCategory = 'MODERATE_VALUE';
    else if (ev >= 0.02) evCategory = 'MARGINAL_VALUE';
    else if (ev >= -0.02) evCategory = 'NEUTRAL';
    else evCategory = 'NO_VALUE';

    return {
      rank: 0,
      marketName: eval_.marketName,
      marketLabel: eval_.marketLabel,
      odd: eval_.odd,
      probability: eval_.modelProbability,
      fairOdd,
      ev,
      evPercent,
      evCategory,
      valueEdgePP,
      score,
      riskLevel: assessRisk(eval_.modelProbability),
      bookmaker: eval_.bookmaker,
    };
  });

  // Ordenar por score (maior primeiro)
  ranked.sort((a, b) => b.score - a.score);

  // Atribuir rank
  ranked.forEach((m, i) => { m.rank = i + 1; });

  return ranked;
}
