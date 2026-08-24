import type { TeamData } from '../types.js';
/**
 * Resultado do cálculo de confiança do modelo.
 */
export interface ConfidenceResult {
    /** Score 0–100 representando a confiança do modelo */
    score: number;
    /** Tamanho efetivo da amostra (média entre mandante e visitante) */
    effectiveSampleSize: number;
    /** Detalhamento dos fatores */
    breakdown: {
        sampleScore: number;
        homeAwayScore: number;
        xgScore: number;
        consistencyScore: number;
    };
    /** Peso recomendado para o modelo vs mercado (0.0–1.0) */
    recommendedModelWeight: number;
    /** Descrição textual da confiança */
    label: 'Muito Alta' | 'Alta' | 'Moderada' | 'Baixa' | 'Muito Baixa';
}
/**
 * Calcula o MODEL CONFIDENCE SCORE (0–100).
 *
 * Quanto maior a amostra e melhor a qualidade dos dados,
 * maior o peso dado ao modelo vs. mercado (shrinkage).
 *
 * Fórmula:
 * - Tamanho da amostra: até 50 pontos (30+ jogos = máximo)
 * - Dados casa/fora separados: até 20 pontos
 * - xG disponível: até 20 pontos
 * - Consistência (baixo desvio padrão): até 10 pontos
 *
 * @param homeTeam Dados do mandante
 * @param awayTeam Dados do visitante
 */
export declare function calculateModelConfidence(homeTeam: TeamData, awayTeam: TeamData): ConfidenceResult;
//# sourceMappingURL=confidence.d.ts.map