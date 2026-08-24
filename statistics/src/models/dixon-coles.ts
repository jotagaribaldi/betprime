// ============================================================
// BetPrime — Correção Dixon-Coles
// Corrige a subavaliação do Poisson independente em placares baixos
// Dixon & Coles (1997) — "Modelling Association Football Scores"
// ============================================================

import type { ScoreMatrix } from '../types.js';

/**
 * Função de correção τ (tau) de Dixon-Coles.
 *
 * Aplica fator corretivo apenas aos placares baixos:
 * (0,0), (1,0), (0,1) e (1,1)
 *
 * @param i Gols do mandante
 * @param j Gols do visitante
 * @param lambdaHome Lambda (gols esperados) do mandante
 * @param lambdaAway Lambda (gols esperados) do visitante
 * @param rho Parâmetro de correlação (negativo = correlação negativa, default -0.1)
 */
function dixonColesTau(
  i: number,
  j: number,
  lambdaHome: number,
  lambdaAway: number,
  rho: number
): number {
  if (i === 0 && j === 0) return 1 - lambdaHome * lambdaAway * rho;
  if (i === 1 && j === 0) return 1 + lambdaAway * rho;
  if (i === 0 && j === 1) return 1 + lambdaHome * rho;
  if (i === 1 && j === 1) return 1 - rho;
  return 1; // Nenhuma correção para placares maiores
}

/**
 * Aplica a correção Dixon-Coles a uma matriz de placares Poisson.
 *
 * A matriz já deve estar calculada via Poisson. Esta função aplica
 * o fator τ apenas nas células (0,0), (1,0), (0,1) e (1,1).
 *
 * Após a correção, a matriz é renormalizada para somar 1.
 *
 * @param matrix Matriz de placares Poisson (modificada in-place)
 * @param lambdaHome Lambda do mandante
 * @param lambdaAway Lambda do visitante
 * @param rho Parâmetro ρ (default -0.1, literatura sugere entre -0.15 e -0.05)
 * @returns Nova matriz corrigida (normalizada)
 */
export function applyDixonColes(
  matrix: ScoreMatrix,
  lambdaHome: number,
  lambdaAway: number,
  rho = -0.1
): ScoreMatrix {
  const rows = matrix.length;
  const cols = matrix[0]?.length ?? 0;

  // Cria cópia corrigida
  const corrected: ScoreMatrix = matrix.map((row, i) =>
    row.map((cell, j) => {
      const tau = dixonColesTau(i, j, lambdaHome, lambdaAway, rho);
      return cell * tau;
    })
  );

  // Renormaliza para somar 1
  let total = 0;
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++)
      total += corrected[i][j];

  if (total <= 0) return corrected;

  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++)
      corrected[i][j] /= total;

  return corrected;
}

/**
 * Calcula a diferença de probabilidade entre Poisson puro e Dixon-Coles
 * para os placares baixos. Útil para detectar divergência entre modelos.
 *
 * @param poissonMatrix Matriz Poisson original
 * @param dcMatrix Matriz corrigida por Dixon-Coles
 * @returns Objeto com diferenças por placar baixo
 */
export function dixonColesDeviation(
  poissonMatrix: ScoreMatrix,
  dcMatrix: ScoreMatrix
): {
  score00: number;
  score10: number;
  score01: number;
  score11: number;
  maxDeviation: number;
} {
  const score00 = dcMatrix[0]?.[0] - poissonMatrix[0]?.[0] || 0;
  const score10 = dcMatrix[1]?.[0] - poissonMatrix[1]?.[0] || 0;
  const score01 = dcMatrix[0]?.[1] - poissonMatrix[0]?.[1] || 0;
  const score11 = dcMatrix[1]?.[1] - poissonMatrix[1]?.[1] || 0;

  const maxDeviation = Math.max(
    Math.abs(score00),
    Math.abs(score10),
    Math.abs(score01),
    Math.abs(score11)
  );

  return { score00, score10, score01, score11, maxDeviation };
}
