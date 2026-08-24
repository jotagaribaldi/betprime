import type { EVCategory } from './ev.js';
import type { UncertaintyBand, RobustEV } from './uncertainty.js';
/** Item ranqueado — enriquecido com dados da Fase 3 */
export interface RankedMarket {
    rank: number;
    marketName: string;
    marketLabel: string;
    odd: number;
    /** Probabilidade híbrida usada no EV (modelo + mercado) */
    probability: number;
    /** Probabilidade do modelo puro (Poisson) */
    modelProbability: number;
    /** Probabilidade implícita do mercado (sem margem) */
    marketProbability: number;
    fairOdd: number;
    ev: number;
    evPercent: number;
    evCategory: EVCategory;
    valueEdgePP: number;
    score: number;
    riskLevel: 'low' | 'medium' | 'high';
    bookmaker?: string;
    /** Divergência entre modelo e mercado em pp */
    divergencePP: number;
    /** Faixa de incerteza da probabilidade */
    uncertaintyBand: UncertaintyBand;
    /** EV em três cenários */
    robustEV: RobustEV;
    /** Se verdadeiro, possível falso value (divergência alta + baixa confiança) */
    isFalseValue: boolean;
    /** Explicação em linguagem natural da recomendação */
    explanation: string;
}
/** Pesos configuráveis do VALUE SCORE */
export interface ScoreWeights {
    ev: number;
    confidence: number;
    robustness: number;
    dataQuality: number;
    consensus: number;
    risk: number;
}
export declare const DEFAULT_SCORE_WEIGHTS: ScoreWeights;
/** Dados de entrada para ranquear um mercado */
export interface MarketEvaluation {
    marketName: string;
    marketLabel: string;
    /** Probabilidade do modelo (Poisson puro ou híbrida) */
    modelProbability: number;
    /** Probabilidade implícita do mercado (SEM margem). Use 1/odd se não tiver. */
    marketProbability: number;
    odd: number;
    bookmaker?: string;
    /** 0-100 confiança do modelo */
    modelConfidence?: number;
    /** Número de jogos na amostra */
    sampleSize?: number;
}
/**
 * Calcula o VALUE SCORE composto para um mercado.
 *
 * SCORE = 40% EV + 20% confiança + 15% robustez
 *       + 10% qualidade dados + 10% vantagem consenso + 5% risco
 *
 * Escala: 0-100
 */
export declare function calculateValueScore(eval_: MarketEvaluation, weights?: ScoreWeights): number;
/**
 * Determina o nível de risco de um mercado.
 */
export declare function assessRisk(probability: number): 'low' | 'medium' | 'high';
/**
 * Ranqueia uma lista de mercados avaliados, ordenando por VALUE SCORE.
 * Inclui cálculos da Fase 3: EV Robusto, Incerteza, Explicação, Falso Value.
 */
export declare function rankMarkets(evaluations: MarketEvaluation[], weights?: ScoreWeights): RankedMarket[];
//# sourceMappingURL=ranking.d.ts.map