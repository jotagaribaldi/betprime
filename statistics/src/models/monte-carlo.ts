// ============================================================
// BetPrime — Simulação Monte Carlo
// Valida as probabilidades dos mercados por amostragem direta
// de distribuições de Poisson independentes.
// firststeps.md — seção 45
// ============================================================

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
 * Amostra um valor de Poisson(lambda) usando o método de Knuth.
 * Eficiente para lambdas pequenos (< 30).
 */
function samplePoisson(lambda: number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= Math.random();
  } while (p > L);
  return k - 1;
}

/**
 * Executa a simulação Monte Carlo de uma partida de futebol.
 *
 * @param lambdaHome Gols esperados do mandante
 * @param lambdaAway Gols esperados do visitante
 * @param simulations Número de simulações (default: 100.000)
 */
export function runMonteCarlo(
  lambdaHome: number,
  lambdaAway: number,
  simulations = 100_000
): MonteCarloResult {
  let homeWin = 0, draw = 0, awayWin = 0;
  let over05 = 0, over15 = 0, over25 = 0, over35 = 0, over45 = 0;
  let bttsYes = 0;
  let homeOrDraw = 0, awayOrDraw = 0;

  const maxGoalsBucket = 9; // 0–8 + "9+"
  const goalsDist = new Array(maxGoalsBucket).fill(0) as number[];

  for (let i = 0; i < simulations; i++) {
    const h = samplePoisson(lambdaHome);
    const a = samplePoisson(lambdaAway);
    const total = h + a;

    if (h > a) homeWin++;
    else if (h === a) draw++;
    else awayWin++;

    if (h >= a) homeOrDraw++;
    if (a >= h) awayOrDraw++;

    if (total > 0.5) over05++;
    if (total > 1.5) over15++;
    if (total > 2.5) over25++;
    if (total > 3.5) over35++;
    if (total > 4.5) over45++;

    if (h >= 1 && a >= 1) bttsYes++;

    const bucket = Math.min(total, maxGoalsBucket - 1);
    goalsDist[bucket]!++;
  }

  const n = simulations;
  return {
    simulations,
    lambdaHome,
    lambdaAway,
    markets: {
      homeWin: homeWin / n,
      draw: draw / n,
      awayWin: awayWin / n,
      over05: over05 / n,
      over15: over15 / n,
      over25: over25 / n,
      over35: over35 / n,
      over45: over45 / n,
      under25: 1 - over25 / n,
      bttsYes: bttsYes / n,
      bttsNo: 1 - bttsYes / n,
      homeOrDraw: homeOrDraw / n,
      awayOrDraw: awayOrDraw / n,
    },
    goalsDistribution: goalsDist.map(c => c / n),
  };
}
