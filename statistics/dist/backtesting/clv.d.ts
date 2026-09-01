import type { CLVResult } from '../types.js';
/**
 * Calcula a margem de vantagem em relação à odd de fechamento (Closing Line Value - CLV)
 *
 * Fórmulas:
 * CLV % = ((placedOdd / closingOdd) - 1) * 100
 *
 * Exemplo:
 * - Apostou em odd 2.40 e a odd fechou em 2.20:
 *   CLV = (2.40 / 2.20 - 1) * 100 = +9.09% (Superou o mercado / Beat Closing Line)
 * - Apostou em 1.80 e a odd fechou em 2.00:
 *   CLV = (1.80 / 2.00 - 1) * 100 = -10.00% (Sub-ótimo / Pior que a odd de fechamento)
 */
export declare function calculateCLV(placedOdd: number, closingOdd: number): CLVResult;
/**
 * Calcula o estatístico médio de CLV para um conjunto de apostas
 */
export declare function calculatePortfolioCLV(records: Array<{
    placedOdd: number;
    closingOdd?: number;
}>): {
    avgClvPercent: number;
    beatClosingRate: number;
    validCount: number;
};
//# sourceMappingURL=clv.d.ts.map