import type { TeamData, H2HData, AnalysisConfig, AnalysisResult } from './types.js';
import type { MarketOddsInput } from './models/hybrid.js';
import type { TicketOdds } from './tickets/ticket-generator.js';
/** Opções avançadas para o motor de análise */
export interface AnalysisOptions {
    /** Odds de mercado para calibração do modelo híbrido */
    marketOdds?: MarketOddsInput;
    /** Usar correção Dixon-Coles (default: true) */
    useDixonColes?: boolean;
    /** Parâmetro ρ do Dixon-Coles (default: -0.1) */
    dixonColesRho?: number;
    /** Forçar peso fixo do modelo (0–1); se omitido, calculado automaticamente */
    modelWeightOverride?: number;
    /** Fase 4: Executar simulação Monte Carlo (default: true) */
    runMonteCarlo?: boolean;
    /** Fase 4: Número de simulações Monte Carlo (default: 100_000) */
    monteCarloSimulations?: number;
    /** Fase 4: Odds para o gerador de bilhetes */
    ticketOdds?: TicketOdds;
    /** Fase 4: Incluir linhas de Handicap Asiático (default: true) */
    includeAsianHandicap?: boolean;
}
/**
 * Executa análise completa de uma partida.
 *
 * Fluxo Fase 4:
 * Dados → Lambdas → Poisson → Dixon-Coles → Mercados
 *       → Confiança → Híbrido → Monte Carlo → Divergência
 *       → Handicap Asiático → Correlações → Bilhetes → Resultado
 */
export declare function runAnalysis(homeTeam: TeamData, awayTeam: TeamData, h2h: H2HData | null, config: AnalysisConfig, matchInfo: {
    date: string;
    competition: string;
    stadium: string;
}, options?: AnalysisOptions): AnalysisResult;
//# sourceMappingURL=engine.d.ts.map