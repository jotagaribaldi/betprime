import type { CalibrationResult } from '../types.js';
export interface HistoricalMatchForCalibration {
    modelProb: number;
    marketProb: number;
    actualOutcome: boolean;
}
/**
 * Otimiza os pesos híbridos (peso_modelo * prob_modelo + peso_mercado * prob_mercado)
 * buscando a combinação que minimiza o Brier Score no histórico.
 */
export declare function optimizeModelWeights(records: HistoricalMatchForCalibration[]): CalibrationResult;
//# sourceMappingURL=auto-calibration.d.ts.map