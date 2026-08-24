// ============================================================
// BetPrime — Value Edge (Margem de Segurança)
// ============================================================

/** Resultado da análise de Value Edge */
export interface ValueEdgeResult {
  /** Probabilidade do modelo */
  modelProbability: number;
  /** Probabilidade implícita do mercado (sem margem) */
  marketProbability: number;
  /** Value Edge em pontos percentuais */
  valueEdgePP: number;
  /** Classificação */
  hasMinimumEdge: boolean;
  /** EV do mercado */
  ev: number;
  /** EV em porcentagem */
  evPercent: number;
}

/** Configuração de margens mínimas */
export interface EdgeThresholds {
  /** EV mínimo para recomendar (default 0.03 = 3%) */
  minEV: number;
  /** Value edge mínimo em pp (default 0.02 = 2pp) */
  minValueEdge: number;
}

export const DEFAULT_EDGE_THRESHOLDS: EdgeThresholds = {
  minEV: 0.03,
  minValueEdge: 0.02,
};

/**
 * Calcula Value Edge e verifica se atende margens mínimas.
 *
 * VALUE EDGE = prob_modelo - prob_implícita_mercado
 * EV = (prob_modelo × odd) - 1
 *
 * NÃO recomendar aposta somente porque EV > 0.
 * Exigir margem mínima configurável.
 */
export function calculateValueEdge(
  modelProbability: number,
  marketProbability: number,
  odd: number,
  thresholds: EdgeThresholds = DEFAULT_EDGE_THRESHOLDS
): ValueEdgeResult {
  const valueEdgePP = modelProbability - marketProbability;
  const ev = (modelProbability * odd) - 1;
  const evPercent = ev * 100;

  const hasMinimumEdge = ev >= thresholds.minEV && valueEdgePP >= thresholds.minValueEdge;

  return {
    modelProbability,
    marketProbability,
    valueEdgePP,
    hasMinimumEdge,
    ev,
    evPercent,
  };
}
