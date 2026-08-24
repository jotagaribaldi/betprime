/**
 * Converte odd decimal para probabilidade implícita.
 * P_implícita = 1 / odd
 */
export declare function impliedProbability(odd: number): number;
/**
 * Converte probabilidade para odd decimal.
 * Odd = 1 / probabilidade
 */
export declare function probabilityToOdd(probability: number): number;
/**
 * Calcula probabilidades implícitas para um conjunto de odds
 * de mercados mutuamente exclusivos (ex: 1X2, Over/Under, BTTS).
 */
export declare function impliedProbabilities(odds: number[]): number[];
//# sourceMappingURL=implied-prob.d.ts.map