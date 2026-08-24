// ============================================================
// BetPrime — Odd Justa (Fair Odds)
// ============================================================

/**
 * Calcula a odd justa a partir da probabilidade final estimada.
 * Fair Odd = 1 / P_final
 */
export function fairOdd(probability: number): number {
  if (probability <= 0 || probability > 1) throw new Error('Probabilidade deve estar entre 0 e 1');
  return 1 / probability;
}

/** Resultado da comparação entre odd disponível e odd justa */
export interface FairOddComparison {
  /** Probabilidade estimada pelo modelo (ou híbrida) */
  probability: number;
  /** Odd justa calculada */
  fairOdd: number;
  /** Odd disponível na casa */
  availableOdd: number;
  /** Se a odd disponível é maior que a justa (potencial value) */
  hasValue: boolean;
  /** Diferença: odd_disponível - odd_justa */
  oddsEdge: number;
  /** Diferença percentual */
  oddsEdgePercent: number;
}

/**
 * Compara odd disponível com odd justa.
 *
 * Se odd_disponível > odd_justa, existe potencial value.
 */
export function compareFairOdd(
  probability: number,
  availableOdd: number
): FairOddComparison {
  const fair = fairOdd(probability);
  const oddsEdge = availableOdd - fair;
  const oddsEdgePercent = (oddsEdge / fair) * 100;

  return {
    probability,
    fairOdd: fair,
    availableOdd,
    hasValue: availableOdd > fair,
    oddsEdge,
    oddsEdgePercent,
  };
}
