/** Resultado do cálculo Kelly */
export interface KellyResult {
    /** Fração Kelly completa (f*) */
    fullKelly: number;
    /** 1/2 Kelly */
    halfKelly: number;
    /** 1/4 Kelly (recomendado) */
    quarterKelly: number;
    /** Stake sugerida em valor (usando 1/4 Kelly) */
    suggestedStake: number;
    /** Stake limitada pelo máximo configurado */
    cappedStake: number;
    /** Se a aposta tem edge (f* > 0) */
    hasEdge: boolean;
}
/** Configuração de gestão de banca */
export interface BankrollConfig {
    /** Valor total da banca */
    bankroll: number;
    /** Fração de Kelly a usar: 'full' | 'half' | 'quarter' */
    kellyFraction: 'full' | 'half' | 'quarter';
    /** Stake máxima como % da banca (default 0.02 = 2%) */
    maxStakePercent: number;
}
export declare const DEFAULT_BANKROLL_CONFIG: BankrollConfig;
/**
 * Calcula o Kelly Criterion.
 *
 * f* = (b×p - q) / b
 *
 * Onde:
 *   b = odd - 1 (net decimal odds)
 *   p = probabilidade estimada de ganhar
 *   q = 1 - p (probabilidade de perder)
 *
 * Se f* <= 0, não há edge e não se deve apostar.
 *
 * SEMPRE usar Kelly fracionário (1/4 Kelly recomendado)
 * para reduzir volatilidade.
 */
export declare function calculateKelly(probability: number, odd: number, config?: BankrollConfig): KellyResult;
//# sourceMappingURL=kelly.d.ts.map