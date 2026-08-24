/** Resultado da remoção de overround */
export interface OverroundResult {
    /** Probabilidades brutas (implícitas) */
    rawProbabilities: number[];
    /** Overround total (ex: 1.05 = 5% de margem) */
    overround: number;
    /** Margem da casa em porcentagem */
    marginPercent: number;
    /** Probabilidades normalizadas (sem margem) */
    fairProbabilities: number[];
}
/**
 * Remove a margem da casa de um conjunto de odds mutuamente exclusivas.
 *
 * Para mercados como 1X2, Over/Under, BTTS:
 * 1. Calcula probabilidades implícitas brutas
 * 2. Soma total (overround, normalmente > 1)
 * 3. Normaliza dividindo cada prob pelo overround
 *
 * @param odds - Array de odds decimais (ex: [2.40, 3.18, 3.60] para 1X2)
 * @returns Probabilidades sem margem e informações do overround
 */
export declare function removeOverround(odds: number[]): OverroundResult;
/**
 * Calcula o overround de um conjunto de odds.
 */
export declare function calculateOverround(odds: number[]): number;
//# sourceMappingURL=overround.d.ts.map