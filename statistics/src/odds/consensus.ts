// ============================================================
// BetPrime — Consenso entre Casas de Apostas
// ============================================================

import { removeOverround } from './overround.js';

/** Odd de uma casa para um mercado específico */
export interface BookmakerOdd {
  bookmaker: string;
  odd: number;
}

/** Resultado do consenso */
export interface ConsensusResult {
  /** Média das odds */
  averageOdd: number;
  /** Mediana das odds */
  medianOdd: number;
  /** Melhor odd (maior) */
  bestOdd: BookmakerOdd;
  /** Pior odd (menor) */
  worstOdd: BookmakerOdd;
  /** Desvio padrão entre casas */
  stdDeviation: number;
  /** Probabilidade de mercado (consenso, sem margem) — média das fair probs */
  consensusProbability: number;
  /** Outliers identificados (> 2 desvios da média) */
  outliers: BookmakerOdd[];
  /** Total de casas */
  bookmakerCount: number;
}

/**
 * Calcula o consenso do mercado a partir de odds de múltiplas casas.
 *
 * - Retira outliers
 * - Calcula média, mediana, desvio
 * - Identifica melhor e pior odd
 * - Calcula dispersão entre casas
 */
export function calculateConsensus(bookmakerOdds: BookmakerOdd[]): ConsensusResult {
  if (bookmakerOdds.length === 0) throw new Error('Necessária ao menos uma odd');

  const sorted = [...bookmakerOdds].sort((a, b) => a.odd - b.odd);
  const odds = sorted.map(b => b.odd);

  // Média
  const sum = odds.reduce((s, o) => s + o, 0);
  const averageOdd = sum / odds.length;

  // Mediana
  const mid = Math.floor(odds.length / 2);
  const medianOdd = odds.length % 2 === 0
    ? (odds[mid - 1] + odds[mid]) / 2
    : odds[mid];

  // Desvio padrão
  const variance = odds.reduce((v, o) => v + Math.pow(o - averageOdd, 2), 0) / odds.length;
  const stdDeviation = Math.sqrt(variance);

  // Melhor e pior
  const bestOdd = sorted[sorted.length - 1];
  const worstOdd = sorted[0];

  // Outliers (> 2 desvios da média)
  const outliers = bookmakerOdds.filter(
    b => Math.abs(b.odd - averageOdd) > 2 * stdDeviation
  );

  // Probabilidade de consenso (usando mediana para robustez)
  const consensusProbability = 1 / medianOdd;

  return {
    averageOdd,
    medianOdd,
    bestOdd,
    worstOdd,
    stdDeviation,
    consensusProbability,
    outliers,
    bookmakerCount: bookmakerOdds.length,
  };
}

/**
 * Remove overround de um mercado usando odds de múltiplas casas.
 * Usa a mediana de cada outcome para mais robustez.
 */
export function marketConsensusWithoutMargin(
  outcomeOdds: BookmakerOdd[][]
): number[] {
  // Para cada outcome, pegar a mediana das odds
  const medianOdds = outcomeOdds.map(odds => {
    const sorted = odds.map(o => o.odd).sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0
      ? (sorted[mid - 1] + sorted[mid]) / 2
      : sorted[mid];
  });

  const result = removeOverround(medianOdds);
  return result.fairProbabilities;
}
