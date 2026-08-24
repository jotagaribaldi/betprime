import type { TeamData, H2HData, AnalysisConfig, AnalysisResult } from './types.js';
import type { MarketOddsInput } from './models/hybrid.js';
/** Opções avançadas para o motor de análise (Fase 3) */
export interface AnalysisOptions {
    /** Odds de mercado para calibração do modelo híbrido */
    marketOdds?: MarketOddsInput;
    /** Usar correção Dixon-Coles (default: true) */
    useDixonColes?: boolean;
    /** Parâmetro ρ do Dixon-Coles (default: -0.1) */
    dixonColesRho?: number;
    /** Forçar peso fixo do modelo (0–1); se omitido, calculado automaticamente */
    modelWeightOverride?: number;
}
/**
 * Executa análise completa de uma partida.
 *
 * Fluxo Fase 3:
 * Dados → Lambdas → Poisson → Dixon-Coles → Mercados
 *       → Confiança → Híbrido → Resultado Enriquecido
 *
 * @param homeTeam Dados do mandante
 * @param awayTeam Dados do visitante
 * @param h2h Dados de confrontos diretos (opcional)
 * @param config Configuração da análise
 * @param matchInfo Informações da partida (data, competição, estádio)
 * @param options Opções avançadas Fase 3 (odds de mercado, Dixon-Coles, etc.)
 */
export declare function runAnalysis(homeTeam: TeamData, awayTeam: TeamData, h2h: H2HData | null, config: AnalysisConfig, matchInfo: {
    date: string;
    competition: string;
    stadium: string;
}, options?: AnalysisOptions): AnalysisResult;
//# sourceMappingURL=engine.d.ts.map