import type { TeamData, H2HData, AnalysisConfig, AnalysisResult } from './types.js';
/**
 * Executa análise completa de uma partida.
 * Segue o fluxo: Dados -> Lambda -> Matriz -> Mercados
 */
export declare function runAnalysis(homeTeam: TeamData, awayTeam: TeamData, h2h: H2HData | null, config: AnalysisConfig, matchInfo: {
    date: string;
    competition: string;
    stadium: string;
}): AnalysisResult;
//# sourceMappingURL=engine.d.ts.map