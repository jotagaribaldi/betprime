import type { ScoreMatrix } from '../types.js';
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
export declare function applyDixonColes(matrix: ScoreMatrix, lambdaHome: number, lambdaAway: number, rho?: number): ScoreMatrix;
/**
 * Calcula a diferença de probabilidade entre Poisson puro e Dixon-Coles
 * para os placares baixos. Útil para detectar divergência entre modelos.
 *
 * @param poissonMatrix Matriz Poisson original
 * @param dcMatrix Matriz corrigida por Dixon-Coles
 * @returns Objeto com diferenças por placar baixo
 */
export declare function dixonColesDeviation(poissonMatrix: ScoreMatrix, dcMatrix: ScoreMatrix): {
    score00: number;
    score10: number;
    score01: number;
    score11: number;
    maxDeviation: number;
};
//# sourceMappingURL=dixon-coles.d.ts.map