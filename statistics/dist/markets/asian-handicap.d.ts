import type { ScoreMatrix } from '../types.js';
/** Linhas de Handicap Asiático suportadas (mandante) */
export type AHLine = 0 | -0.25 | -0.5 | -0.75 | -1 | -1.25 | -1.5 | 0.25 | 0.5 | 0.75 | 1 | 1.25 | 1.5;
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
export declare function calculateAHEV(outcome: AHOutcome, odd: number): number;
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
export declare function calculateAsianHandicap(matrix: ScoreMatrix, line: AHLine): AsianHandicapResult;
/**
 * Gera todas as linhas padrão de Handicap Asiático para uma partida.
 */
export declare function calculateAllHandicapLines(matrix: ScoreMatrix): AsianHandicapResult[];
/**
 * Calcula a odd justa para uma linha de AH
 * (perspectiva do mandante).
 *
 * Para linhas quarter-ball, a "probabilidade efetiva" é:
 * win + halfWin × 0.5 + push × 0 (descartamos push pois é devolução neutra)
 */
export declare function ahFairOdd(outcome: AHOutcome): number;
//# sourceMappingURL=asian-handicap.d.ts.map