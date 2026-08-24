/** Resultado do cálculo de EV */
export interface EVResult {
    /** Probabilidade final estimada */
    probability: number;
    /** Odd disponível */
    odd: number;
    /** EV = (prob × odd) - 1 */
    ev: number;
    /** EV em porcentagem */
    evPercent: number;
    /** Classificação do EV */
    category: EVCategory;
}
export type EVCategory = 'STRONG_VALUE' | 'MODERATE_VALUE' | 'MARGINAL_VALUE' | 'NEUTRAL' | 'NO_VALUE';
/** Limites configuráveis para categorização */
export interface EVThresholds {
    strongValue: number;
    moderateValue: number;
    marginalValue: number;
    neutral: number;
}
export declare const DEFAULT_EV_THRESHOLDS: EVThresholds;
/**
 * Calcula o Valor Esperado (EV).
 * EV = (probabilidade_final × odd) - 1
 *
 * Exibido em porcentagem.
 * Um EV de +10% significa que, no longo prazo, cada R$1 apostado
 * retorna R$1.10 em média.
 */
export declare function calculateEV(probability: number, odd: number, thresholds?: EVThresholds): EVResult;
/**
 * Texto descritivo da categoria de EV em PT-BR.
 */
export declare function evCategoryLabel(category: EVCategory): string;
/**
 * Texto explicativo de EV negativo (educação estatística).
 */
export declare function evExplanation(result: EVResult): string;
//# sourceMappingURL=ev.d.ts.map