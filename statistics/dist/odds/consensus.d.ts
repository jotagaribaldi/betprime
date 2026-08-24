/** Odd de uma casa para um mercado específico */
export interface BookmakerOdd {
    bookmaker: string;
    odd: number;
}
/** Resultado do consenso */
export interface ConsensusResult {
    /** Média das odds */
    averageOdd: number;
    /** Mediana das odds */
    medianOdd: number;
    /** Melhor odd (maior) */
    bestOdd: BookmakerOdd;
    /** Pior odd (menor) */
    worstOdd: BookmakerOdd;
    /** Desvio padrão entre casas */
    stdDeviation: number;
    /** Probabilidade de mercado (consenso, sem margem) — média das fair probs */
    consensusProbability: number;
    /** Outliers identificados (> 2 desvios da média) */
    outliers: BookmakerOdd[];
    /** Total de casas */
    bookmakerCount: number;
}
/**
 * Calcula o consenso do mercado a partir de odds de múltiplas casas.
 *
 * - Retira outliers
 * - Calcula média, mediana, desvio
 * - Identifica melhor e pior odd
 * - Calcula dispersão entre casas
 */
export declare function calculateConsensus(bookmakerOdds: BookmakerOdd[]): ConsensusResult;
/**
 * Remove overround de um mercado usando odds de múltiplas casas.
 * Usa a mediana de cada outcome para mais robustez.
 */
export declare function marketConsensusWithoutMargin(outcomeOdds: BookmakerOdd[][]): number[];
//# sourceMappingURL=consensus.d.ts.map