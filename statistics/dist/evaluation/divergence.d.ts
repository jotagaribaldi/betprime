import type { MatchResultProbs, OverUnderProb, BTTSProbs } from '../types.js';
import type { MonteCarloResult } from '../models/monte-carlo.js';
/** Divergência de um único mercado entre modelos */
export interface MarketDivergence {
    /** Nome do mercado */
    market: string;
    /** Probabilidade Poisson (sem DC) */
    poisson: number;
    /** Probabilidade Dixon-Coles */
    dixonColes: number;
    /** Probabilidade Monte Carlo */
    monteCarlo: number;
    /** Máxima diferença (pp) entre os três modelos */
    maxDeltaPP: number;
    /** Nível de divergência */
    level: 'baixa' | 'moderada' | 'elevada';
}
/** Relatório completo de divergência */
export interface DivergenceReport {
    /** Divergências por mercado */
    markets: MarketDivergence[];
    /** Divergência global máxima (pp) */
    globalMaxDelta: number;
    /** Nível global de divergência */
    globalLevel: 'baixa' | 'moderada' | 'elevada';
    /** Fator de redução de confiança sugerido (0–1, 1 = sem redução) */
    confidenceReductionFactor: number;
    /** Resumo em PT-BR */
    summary: string;
}
/**
 * Gera relatório de divergência entre os três modelos para os
 * mercados 1X2, Over 2.5 e BTTS.
 */
export declare function calculateDivergence(poissonResult: {
    matchResult: MatchResultProbs;
    overUnder: OverUnderProb[];
    btts: BTTSProbs;
}, dcResult: {
    matchResult: MatchResultProbs;
    overUnder: OverUnderProb[];
    btts: BTTSProbs;
}, mc: MonteCarloResult): DivergenceReport;
//# sourceMappingURL=divergence.d.ts.map