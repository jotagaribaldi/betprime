import type { ScoreMatrix } from '../types.js';
export declare function factorial(n: number): number;
/** P(X = k) = (e^(-λ) × λ^k) / k! */
export declare function poissonPMF(k: number, lambda: number): number;
/** Distribuição de Poisson para 0..maxGoals */
export declare function poissonDistribution(lambda: number, maxGoals?: number): number[];
/** Gera matriz de placares: cell[i][j] = P(home=i) × P(away=j) */
export declare function generateScoreMatrix(lambdaHome: number, lambdaAway: number, maxGoals?: number): ScoreMatrix;
/** Normaliza matriz para soma = 1.0 */
export declare function normalizeMatrix(matrix: ScoreMatrix): ScoreMatrix;
export declare function matrixSum(matrix: ScoreMatrix): number;
//# sourceMappingURL=poisson.d.ts.map