/** Resultado da simulação Monte Carlo por mercado */
export interface MonteCarloMarket {
    /** Nome do mercado */
    market: string;
    /** Probabilidade calculada por Monte Carlo (0–1) */
    probability: number;
}
/** Resultado completo de uma simulação Monte Carlo */
export interface MonteCarloResult {
    /** Número de simulações executadas */
    simulations: number;
    /** Lambdas usados na simulação */
    lambdaHome: number;
    lambdaAway: number;
    /** Probabilidades dos principais mercados */
    markets: {
        homeWin: number;
        draw: number;
        awayWin: number;
        over05: number;
        over15: number;
        over25: number;
        over35: number;
        over45: number;
        under25: number;
        bttsYes: number;
        bttsNo: number;
        homeOrDraw: number;
        awayOrDraw: number;
    };
    /** Distribuição de gols simulada (0–8+) */
    goalsDistribution: number[];
}
/**
 * Executa a simulação Monte Carlo de uma partida de futebol.
 *
 * @param lambdaHome Gols esperados do mandante
 * @param lambdaAway Gols esperados do visitante
 * @param simulations Número de simulações (default: 100.000)
 */
export declare function runMonteCarlo(lambdaHome: number, lambdaAway: number, simulations?: number): MonteCarloResult;
//# sourceMappingURL=monte-carlo.d.ts.map