// ============================================================
// BetPrime — Model Confidence Score
// Calcula o grau de confiança no modelo baseado em
// qualidade e quantidade dos dados disponíveis
// ============================================================

import type { TeamData } from '../types.js';

/**
 * Resultado do cálculo de confiança do modelo.
 */
export interface ConfidenceResult {
  /** Score 0–100 representando a confiança do modelo */
  score: number;
  /** Tamanho efetivo da amostra (média entre mandante e visitante) */
  effectiveSampleSize: number;
  /** Detalhamento dos fatores */
  breakdown: {
    sampleScore: number;   // Contribuição do tamanho da amostra (0–50)
    homeAwayScore: number; // Contribuição dos dados casa/fora (0–20)
    xgScore: number;       // Contribuição do xG disponível (0–20)
    consistencyScore: number; // Consistência dos dados (0–10)
  };
  /** Peso recomendado para o modelo vs mercado (0.0–1.0) */
  recommendedModelWeight: number;
  /** Descrição textual da confiança */
  label: 'Muito Alta' | 'Alta' | 'Moderada' | 'Baixa' | 'Muito Baixa';
}

/**
 * Calcula o MODEL CONFIDENCE SCORE (0–100).
 *
 * Quanto maior a amostra e melhor a qualidade dos dados,
 * maior o peso dado ao modelo vs. mercado (shrinkage).
 *
 * Fórmula:
 * - Tamanho da amostra: até 50 pontos (30+ jogos = máximo)
 * - Dados casa/fora separados: até 20 pontos
 * - xG disponível: até 20 pontos
 * - Consistência (baixo desvio padrão): até 10 pontos
 *
 * @param homeTeam Dados do mandante
 * @param awayTeam Dados do visitante
 */
export function calculateModelConfidence(
  homeTeam: TeamData,
  awayTeam: TeamData
): ConfidenceResult {
  const homeGames = homeTeam.recentGames;
  const awayGames = awayTeam.recentGames;
  const totalGames = homeGames.length + awayGames.length;
  const effectiveSampleSize = totalGames / 2;

  // ── 1. Score por tamanho de amostra (0–50 pts) ──────────────────────────────
  // Menos de 5 jogos por time → muito baixo
  // 10 jogos → moderado
  // 20 jogos → alto
  // 30+ jogos → máximo
  const sampleScore = Math.min(effectiveSampleSize / 30, 1) * 50;

  // ── 2. Score por dados casa/fora separados (0–20 pts) ───────────────────────
  const homeHomeGames = homeGames.filter(g => g.isHome).length;
  const awayAwayGames = awayGames.filter(g => !g.isHome).length;
  const homeAwayRatio = Math.min(
    (homeHomeGames + awayAwayGames) / Math.max(totalGames, 1),
    1
  );
  const homeAwayScore = homeAwayRatio * 20;

  // ── 3. Score por disponibilidade de xG (0–20 pts) ───────────────────────────
  const homeXgCount = homeGames.filter(g => g.xg !== undefined).length;
  const awayXgCount = awayGames.filter(g => g.xg !== undefined).length;
  const xgRatio = (homeXgCount + awayXgCount) / Math.max(totalGames, 1);
  const xgScore = xgRatio * 20;

  // ── 4. Score por consistência dos dados (0–10 pts) ──────────────────────────
  // Usa desvio padrão dos gols marcados: menor desvio = maior consistência
  // (times com resultados muito erráticos têm menor previsibilidade)
  const allScoredHome = homeGames.map(g => g.goalsScored);
  const allScoredAway = awayGames.map(g => g.goalsScored);
  const allScored = [...allScoredHome, ...allScoredAway];

  let consistencyScore = 5; // Base médio
  if (allScored.length >= 5) {
    const mean = allScored.reduce((s, v) => s + v, 0) / allScored.length;
    const variance = allScored.reduce((s, v) => s + (v - mean) ** 2, 0) / allScored.length;
    const stdDev = Math.sqrt(variance);
    // stdDev próximo a 0 → consistência máxima; stdDev > 2 → inconsistente
    consistencyScore = Math.max(0, 10 - stdDev * 3);
  }

  // ── Total ────────────────────────────────────────────────────────────────────
  const rawScore = sampleScore + homeAwayScore + xgScore + consistencyScore;
  const score = Math.max(0, Math.min(100, rawScore));

  // ── Peso recomendado para o modelo (0.3–0.75) ────────────────────────────────
  // Com score 0 → 30% modelo (confiança mínima)
  // Com score 100 → 75% modelo (confiança máxima)
  const recommendedModelWeight = 0.30 + (score / 100) * 0.45;

  // ── Label ────────────────────────────────────────────────────────────────────
  let label: ConfidenceResult['label'];
  if (score >= 75) label = 'Muito Alta';
  else if (score >= 55) label = 'Alta';
  else if (score >= 35) label = 'Moderada';
  else if (score >= 15) label = 'Baixa';
  else label = 'Muito Baixa';

  return {
    score,
    effectiveSampleSize,
    breakdown: {
      sampleScore,
      homeAwayScore,
      xgScore,
      consistencyScore,
    },
    recommendedModelWeight,
    label,
  };
}
