// ============================================================
// BetPrime — Detecção de Divergência entre Modelos
// Compara Poisson, Dixon-Coles e Monte Carlo para os mercados
// principais e sinaliza divergências.
// firststeps.md — seção 46
// ============================================================

import type { MatchResultProbs, OverUnderProb, BTTSProbs } from '../types.js';
import type { MonteCarloResult } from '../models/monte-carlo.js';

/** Divergência de um único mercado entre modelos */
export interface MarketDivergence {
  /** Nome do mercado */
  market: string;
  /** Probabilidade Poisson (sem DC) */
  poisson: number;
  /** Probabilidade Dixon-Coles */
  dixonColes: number;
  /** Probabilidade Monte Carlo */
  monteCarlo: number;
  /** Máxima diferença (pp) entre os três modelos */
  maxDeltaPP: number;
  /** Nível de divergência */
  level: 'baixa' | 'moderada' | 'elevada';
}

/** Relatório completo de divergência */
export interface DivergenceReport {
  /** Divergências por mercado */
  markets: MarketDivergence[];
  /** Divergência global máxima (pp) */
  globalMaxDelta: number;
  /** Nível global de divergência */
  globalLevel: 'baixa' | 'moderada' | 'elevada';
  /** Fator de redução de confiança sugerido (0–1, 1 = sem redução) */
  confidenceReductionFactor: number;
  /** Resumo em PT-BR */
  summary: string;
}

function divergenceLevel(deltaPP: number): MarketDivergence['level'] {
  if (deltaPP >= 8) return 'elevada';
  if (deltaPP >= 4) return 'moderada';
  return 'baixa';
}

function confidenceReduction(globalDelta: number): number {
  if (globalDelta >= 10) return 0.6;
  if (globalDelta >= 8)  return 0.7;
  if (globalDelta >= 5)  return 0.85;
  if (globalDelta >= 3)  return 0.93;
  return 1.0;
}

/**
 * Gera relatório de divergência entre os três modelos para os
 * mercados 1X2, Over 2.5 e BTTS.
 */
export function calculateDivergence(
  poissonResult: { matchResult: MatchResultProbs; overUnder: OverUnderProb[]; btts: BTTSProbs },
  dcResult: { matchResult: MatchResultProbs; overUnder: OverUnderProb[]; btts: BTTSProbs },
  mc: MonteCarloResult
): DivergenceReport {
  const ou25Poisson = poissonResult.overUnder.find(o => o.line === 2.5)?.over ?? 0;
  const ou25DC = dcResult.overUnder.find(o => o.line === 2.5)?.over ?? 0;

  const comparisons: Array<{ name: string; p: number; dc: number; mc: number }> = [
    { name: 'Vitória Mandante', p: poissonResult.matchResult.homeWin,  dc: dcResult.matchResult.homeWin,  mc: mc.markets.homeWin  },
    { name: 'Empate',           p: poissonResult.matchResult.draw,      dc: dcResult.matchResult.draw,      mc: mc.markets.draw      },
    { name: 'Vitória Visitante',p: poissonResult.matchResult.awayWin,   dc: dcResult.matchResult.awayWin,   mc: mc.markets.awayWin   },
    { name: 'Over 2.5',         p: ou25Poisson,                         dc: ou25DC,                         mc: mc.markets.over25    },
    { name: 'BTTS Sim',         p: poissonResult.btts.yes,              dc: dcResult.btts.yes,              mc: mc.markets.bttsYes   },
  ];

  const markets: MarketDivergence[] = comparisons.map(({ name, p, dc, mc: mcP }) => {
    const values = [p, dc, mcP];
    const maxVal = Math.max(...values);
    const minVal = Math.min(...values);
    const deltaPP = (maxVal - minVal) * 100;
    return {
      market: name,
      poisson: p,
      dixonColes: dc,
      monteCarlo: mcP,
      maxDeltaPP: deltaPP,
      level: divergenceLevel(deltaPP),
    };
  });

  const globalMaxDelta = Math.max(...markets.map(m => m.maxDeltaPP));
  const globalLevel = divergenceLevel(globalMaxDelta);
  const factor = confidenceReduction(globalMaxDelta);

  let summary: string;
  if (globalLevel === 'elevada') {
    summary = `Divergência elevada entre os modelos (máx. ${globalMaxDelta.toFixed(1)}pp). A confiança foi reduzida automaticamente. Analise os dados de entrada com atenção.`;
  } else if (globalLevel === 'moderada') {
    summary = `Divergência moderada entre os modelos (máx. ${globalMaxDelta.toFixed(1)}pp). Os modelos concordam na direção, mas diferem em magnitude.`;
  } else {
    summary = `Os três modelos convergem bem (máx. ${globalMaxDelta.toFixed(1)}pp). Alta consistência nas estimativas.`;
  }

  return {
    markets,
    globalMaxDelta,
    globalLevel,
    confidenceReductionFactor: factor,
    summary,
  };
}
