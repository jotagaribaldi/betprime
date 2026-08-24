import type { ScoreMatrix, OverUnderProb, GoalsDistribution } from '../types.js';
/**
 * Calcula a distribuição do total de gols a partir da matriz de placares.
 */
export declare function calculateGoalsDistribution(matrix: ScoreMatrix): GoalsDistribution;
/**
 * Calcula probabilidades Over/Under para todas as linhas padrão.
 * Derivadas diretamente da matriz de placares — nunca independentes.
 */
export declare function calculateOverUnder(matrix: ScoreMatrix): OverUnderProb[];
//# sourceMappingURL=over-under.d.ts.map