/**
 * Calcula a odd justa a partir da probabilidade final estimada.
 * Fair Odd = 1 / P_final
 */
export declare function fairOdd(probability: number): number;
/** Resultado da comparação entre odd disponível e odd justa */
export interface FairOddComparison {
    /** Probabilidade estimada pelo modelo (ou híbrida) */
    probability: number;
    /** Odd justa calculada */
    fairOdd: number;
    /** Odd disponível na casa */
    availableOdd: number;
    /** Se a odd disponível é maior que a justa (potencial value) */
    hasValue: boolean;
    /** Diferença: odd_disponível - odd_justa */
    oddsEdge: number;
    /** Diferença percentual */
    oddsEdgePercent: number;
}
/**
 * Compara odd disponível com odd justa.
 *
 * Se odd_disponível > odd_justa, existe potencial value.
 */
export declare function compareFairOdd(probability: number, availableOdd: number): FairOddComparison;
//# sourceMappingURL=fair-odds.d.ts.map