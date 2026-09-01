import type { ScoreMatrix } from '../types.js';
/** Par de mercados e sua correlação */
export interface MarketCorrelation {
    /** Nome do mercado A */
    marketA: string;
    /** Nome do mercado B */
    marketB: string;
    /** P(A ∩ B) — probabilidade conjunta */
    jointProbability: number;
    /** P(A) */
    probA: number;
    /** P(B) */
    probB: number;
    /** Coeficiente de correlação de Matthews φ */
    phi: number;
    /** Classificação da correlação */
    strength: 'forte_positiva' | 'moderada_positiva' | 'neutra' | 'moderada_negativa' | 'forte_negativa';
    /** Descrição em PT-BR */
    description: string;
}
/** Predicado que classifica um placar (h, a) */
type ScorePredicate = (homeGoals: number, awayGoals: number) => boolean;
declare const PREDICATES: Record<string, ScorePredicate>;
declare const LABELS: Record<string, string>;
/**
 * Calcula a correlação entre dois mercados nomeados.
 */
export declare function calculateMarketCorrelation(matrix: ScoreMatrix, keyA: keyof typeof PREDICATES, keyB: keyof typeof PREDICATES): MarketCorrelation;
/**
 * Calcula as correlações para todos os pares relevantes.
 */
export declare function calculateAllCorrelations(matrix: ScoreMatrix): MarketCorrelation[];
/**
 * Calcula a probabilidade conjunta de dois mercados (para bilhetes combinados).
 * Mais preciso que p1 × p2 pois usa a distribuição conjunta real.
 */
export declare function jointProbability(matrix: ScoreMatrix, keyA: keyof typeof PREDICATES, keyB: keyof typeof PREDICATES): number;
export { PREDICATES, LABELS };
//# sourceMappingURL=correlation.d.ts.map