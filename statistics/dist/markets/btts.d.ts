import type { ScoreMatrix, BTTSProbs } from '../types.js';
/**
 * Calcula BTTS a partir da distribuição conjunta (matriz de placares).
 * BTTS SIM = P(home >= 1 E away >= 1) — derivado da matriz, NUNCA independente.
 */
export declare function calculateBTTS(matrix: ScoreMatrix): BTTSProbs;
//# sourceMappingURL=btts.d.ts.map