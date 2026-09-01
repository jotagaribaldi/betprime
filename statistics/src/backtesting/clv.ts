import type { CLVResult } from '../types.js';

/**
 * Calcula a margem de vantagem em relação à odd de fechamento (Closing Line Value - CLV)
 *
 * Fórmulas:
 * CLV % = ((placedOdd / closingOdd) - 1) * 100
 *
 * Exemplo:
 * - Apostou em odd 2.40 e a odd fechou em 2.20:
 *   CLV = (2.40 / 2.20 - 1) * 100 = +9.09% (Superou o mercado / Beat Closing Line)
 * - Apostou em 1.80 e a odd fechou em 2.00:
 *   CLV = (1.80 / 2.00 - 1) * 100 = -10.00% (Sub-ótimo / Pior que a odd de fechamento)
 */
export function calculateCLV(placedOdd: number, closingOdd: number): CLVResult {
  if (placedOdd <= 0 || closingOdd <= 0) {
    return {
      placedOdd,
      closingOdd,
      clvPercent: 0,
      beatClosingLine: false,
    };
  }

  const clvPercent = ((placedOdd / closingOdd) - 1) * 100;
  const beatClosingLine = clvPercent > 0;

  return {
    placedOdd,
    closingOdd,
    clvPercent: Number(clvPercent.toFixed(2)),
    beatClosingLine,
  };
}

/**
 * Calcula o estatístico médio de CLV para um conjunto de apostas
 */
export function calculatePortfolioCLV(records: Array<{ placedOdd: number; closingOdd?: number }>): {
  avgClvPercent: number;
  beatClosingRate: number;
  validCount: number;
} {
  const validRecords = records.filter(
    (r): r is { placedOdd: number; closingOdd: number } => typeof r.closingOdd === 'number' && r.closingOdd > 0
  );

  if (validRecords.length === 0) {
    return {
      avgClvPercent: 0,
      beatClosingRate: 0,
      validCount: 0,
    };
  }

  let totalClv = 0;
  let beatCount = 0;

  for (const r of validRecords) {
    const clv = calculateCLV(r.placedOdd, r.closingOdd);
    totalClv += clv.clvPercent;
    if (clv.beatClosingLine) beatCount++;
  }

  const avgClvPercent = totalClv / validRecords.length;
  const beatClosingRate = (beatCount / validRecords.length) * 100;

  return {
    avgClvPercent: Number(avgClvPercent.toFixed(2)),
    beatClosingRate: Number(beatClosingRate.toFixed(2)),
    validCount: validRecords.length,
  };
}
