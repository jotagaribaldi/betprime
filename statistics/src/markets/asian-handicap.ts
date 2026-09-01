// ============================================================
// BetPrime — Handicap Asiático
// Calcula corretamente as probabilidades de cada linha de AH
// derivando sempre da score matrix (nunca independente).
// firststeps.md — seção 12
// ============================================================

import type { ScoreMatrix } from '../types.js';

/** Linhas de Handicap Asiático suportadas (mandante) */
export type AHLine =
  | 0 | -0.25 | -0.5 | -0.75 | -1 | -1.25 | -1.5
  | 0.25 | 0.5 | 0.75 | 1 | 1.25 | 1.5;

/** Resultado de uma linha de AH para o mandante */
export interface AHOutcome {
  /** Probabilidade de vitória integral (recebe retorno total) */
  win: number;
  /** Probabilidade de meia-vitória (recebe metade da aposta) */
  halfWin: number;
  /** Probabilidade de push/devolução (recebe a aposta de volta) */
  push: number;
  /** Probabilidade de meia-derrota (perde metade da aposta) */
  halfLoss: number;
  /** Probabilidade de derrota integral (perde aposta) */
  loss: number;
}

/** Resultado do cálculo de Handicap Asiático para uma linha */
export interface AsianHandicapResult {
  /** Linha do handicap (positivo = favorece mandante) */
  line: AHLine;
  /** Resultado para quem apostar no mandante com esse HC */
  home: AHOutcome;
  /** Resultado para quem apostar no visitante com esse HC */
  away: AHOutcome;
}

/**
 * Calcula o EV esperado de uma aposta de AH dado o outcome e odd.
 * EV = winProb × odd + halfWinProb × (odd − 1) / 2 × odd ??? 
 * Na verdade o retorno de meia vitória é: apostou X, recebe X + X*(odd-1)/2
 * Retorno de meia derrota: recebe X/2 (meia devolução)
 *
 * Fórmula correta:
 * EV = win×odd + halfWin×(1 + (odd-1)/2) + push×1 + halfLoss×0.5 + loss×0 − 1
 */
export function calculateAHEV(outcome: AHOutcome, odd: number): number {
  return (
    outcome.win * odd +
    outcome.halfWin * (1 + (odd - 1) / 2) +
    outcome.push * 1 +
    outcome.halfLoss * 0.5 +
    outcome.loss * 0
  ) - 1;
}

/**
 * Calcula as probabilidades para uma linha de Handicap Asiático,
 * derivando da score matrix.
 *
 * Handicap positivo (home +0.5): mandante ganha se vencer ou empatar.
 * Handicap negativo (home -0.5): mandante ganha só se vencer por ≥ 1.
 *
 * Linhas quarter-ball (±0.25, ±0.75, ±1.25) dividem a aposta em duas
 * linhas adjacentes e retornam a média das duas linhas inteiras.
 *
 * @param matrix Score matrix [home][away]
 * @param line Linha do AH (perspectiva do mandante, ex: -0.5 = mandante cede 0.5 gols)
 */
export function calculateAsianHandicap(
  matrix: ScoreMatrix,
  line: AHLine
): AsianHandicapResult {
  // Linhas "quarter ball" são divididas em duas metades
  const isQuarter = (line * 4) % 2 !== 0; // ±0.25, ±0.75, ±1.25

  if (isQuarter) {
    // Quarter-ball: stake split 50/50 between two adjacent lines.
    // Example: AH -0.25 → 50% on AH -0.5, 50% on AH 0
    //   AH -0.5 has no push (only win/loss)
    //   AH 0 has push on draws
    //
    // For AH -0.25 HOME:
    //   if homeWin > 0: both halves win → WIN FULL
    //   if draw: AH -0.5 half LOSES; AH 0 half PUSHES → net HALF-LOSS
    //   if awayWin: both halves lose → LOSS
    //
    // For AH +0.25 HOME:
    //   if homeWin: both win → WIN FULL
    //   if draw: AH 0 PUSHES; AH +0.5 WINS → net HALF-WIN
    //   if awayWin: both lose → LOSS

    const lowerLine = Math.floor(line * 2) / 2 as AHLine; // e.g. -0.5 for AH -0.25
    const upperLine = Math.ceil(line * 2) / 2 as AHLine;   // e.g. 0 for AH -0.25

    const lower = calculateHalfLine(matrix, lowerLine); // half-line (no push)
    const upper = calculateHalfLine(matrix, upperLine); // integer line (may have push)

    // The integer line (upper for negative AH, lower for positive AH) is the one with push.
    // For negative quarter (e.g. -0.25): upper has push
    //   halfLoss = upper.home.push (draw → push on upper, loss on lower → net halfLoss)
    //   halfWin  = 0 (can't win on push side and win on other without full win)
    // For positive quarter (e.g. +0.25): lower has push (AH 0 with +0.25 → lowerLine = 0)
    //   halfWin  = lower.home.push (draw → push on lower, win on upper → net halfWin)
    //   halfLoss = 0

    const home: AHOutcome = {
      win:      lower.home.win,        // wins on lower (requires more) → wins on both
      halfWin:  upper.home.push * (line > 0 ? 1 : 0), // positive quarter only: upper push → halfWin
      push:     0,
      halfLoss: upper.home.push * (line < 0 ? 1 : 0), // negative quarter only: upper push → halfLoss
      loss:     lower.home.loss,       // loses on lower → loses on both
    };

    // Renormalize
    const homeTotal = home.win + home.halfWin + home.push + home.halfLoss + home.loss;
    if (homeTotal > 0) {
      home.win /= homeTotal;
      home.halfWin /= homeTotal;
      home.push /= homeTotal;
      home.halfLoss /= homeTotal;
      home.loss /= homeTotal;
    }

    const away: AHOutcome = {
      win:      lower.away.win,
      halfWin:  upper.away.push * (line < 0 ? 1 : 0), // negative quarter: upper push → halfWin for away
      push:     0,
      halfLoss: upper.away.push * (line > 0 ? 1 : 0), // positive quarter: upper push → halfLoss for away
      loss:     lower.away.loss,
    };

    const awayTotal = away.win + away.halfWin + away.push + away.halfLoss + away.loss;
    if (awayTotal > 0) {
      away.win /= awayTotal;
      away.halfWin /= awayTotal;
      away.push /= awayTotal;
      away.halfLoss /= awayTotal;
      away.loss /= awayTotal;
    }

    return { line, home, away };
  }

  return calculateHalfLine(matrix, line);
}

/**
 * Calcula uma linha inteira (0, ±0.5, ±1, ±1.5) ou a sub-linha de uma quarter.
 */
function calculateHalfLine(
  matrix: ScoreMatrix,
  line: AHLine
): AsianHandicapResult {
  const n = matrix.length;
  let homeWin = 0, homePush = 0, homeLoss = 0;

  for (let h = 0; h < n; h++) {
    for (let a = 0; a < (matrix[h]?.length ?? 0); a++) {
      const p = matrix[h]?.[a] ?? 0;
      const diff = h - a; // gols do mandante − visitante

      // diff > |line|: mandante "cobre" o handicap → vitória
      // diff === line (só ocorre em linhas inteiras): empate → push (devolução)
      // diff < line: mandante não cobre → derrota

      if (diff + line > 0) {
        homeWin += p;
      } else if (diff + line === 0) {
        homePush += p;
      } else {
        homeLoss += p;
      }
    }
  }

  const homeOutcome: AHOutcome = {
    win: homeWin,
    halfWin: 0,
    push: homePush,
    halfLoss: 0,
    loss: homeLoss,
  };

  const awayOutcome: AHOutcome = {
    win: homeLoss,
    halfWin: 0,
    push: homePush,
    halfLoss: 0,
    loss: homeWin,
  };

  return { line, home: homeOutcome, away: awayOutcome };
}

/**
 * Gera todas as linhas padrão de Handicap Asiático para uma partida.
 */
export function calculateAllHandicapLines(matrix: ScoreMatrix): AsianHandicapResult[] {
  const lines: AHLine[] = [
    -1.5, -1.25, -1, -0.75, -0.5, -0.25,
    0,
    0.25, 0.5, 0.75, 1, 1.25, 1.5,
  ];

  return lines.map(line => calculateAsianHandicap(matrix, line));
}

/**
 * Calcula a odd justa para uma linha de AH
 * (perspectiva do mandante).
 *
 * Para linhas quarter-ball, a "probabilidade efetiva" é:
 * win + halfWin × 0.5 + push × 0 (descartamos push pois é devolução neutra)
 */
export function ahFairOdd(outcome: AHOutcome): number {
  const effectiveProb = outcome.win + outcome.halfWin * 0.5;
  if (effectiveProb <= 0) return Infinity;
  return 1 / effectiveProb;
}
