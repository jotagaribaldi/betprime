import type { ScoreMatrix, MatchResultProbs } from '../types.js';
/**
 * Calcula probabilidades 1X2 a partir da matriz de placares.
 * Home Win: soma de todas as células onde i > j
 * Draw: soma de todas as células onde i === j
 * Away Win: soma de todas as células onde i < j
 */
export declare function calculateMatchResult(matrix: ScoreMatrix): MatchResultProbs;
//# sourceMappingURL=match-result.d.ts.map