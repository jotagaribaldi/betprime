import { describe, it, expect } from 'vitest';
import { runBacktest } from '../src/backtesting/backtest-engine.js';
import { BacktestRecordInput } from '../src/types.js';

describe('Backtest Engine', () => {

  const sampleRecords: BacktestRecordInput[] = [
    {
      analysisId: '1',
      homeTeam: 'Grêmio',
      awayTeam: 'São Paulo',
      marketName: 'Grêmio ou Empate',
      modelProb: 0.72,
      placedOdd: 1.45,
      closingOdd: 1.40,
      stake: 100,
      actualHomeGoals: 2,
      actualAwayGoals: 1,
      isWin: true,
    },
    {
      analysisId: '2',
      homeTeam: 'Flamengo',
      awayTeam: 'Fluminense',
      marketName: 'Over 2.5',
      modelProb: 0.58,
      placedOdd: 1.95,
      closingOdd: 1.90,
      stake: 100,
      actualHomeGoals: 0,
      actualAwayGoals: 1,
      isWin: false,
    },
    {
      analysisId: '3',
      homeTeam: 'Palmeiras',
      awayTeam: 'Corinthians',
      marketName: 'Palmeiras Vence',
      modelProb: 0.65,
      placedOdd: 1.70,
      closingOdd: 1.65,
      stake: 100,
      actualHomeGoals: 3,
      actualAwayGoals: 0,
      isWin: true,
    },
  ];

  it('deve calcular métricas de resultado de carteira corretamente', () => {
    const summary = runBacktest(sampleRecords, 1000);

    expect(summary.totalBets).toBe(3);
    expect(summary.wins).toBe(2);
    expect(summary.losses).toBe(1);
    expect(summary.hitRate).toBe(66.67);
    expect(summary.totalStaked).toBe(300);

    // Lucro: +45 (1) - 100 (2) + 70 (3) = +15
    expect(summary.totalProfit).toBe(15);
    expect(summary.roi).toBe(5); // 15 / 300 * 100
    expect(summary.equityCurve.length).toBe(4);
    expect(summary.equityCurve[3]?.bankroll).toBe(1015);
  });

  it('deve tratar lista vazia com segurança', () => {
    const summary = runBacktest([], 1000);
    expect(summary.totalBets).toBe(0);
    expect(summary.roi).toBe(0);
    expect(summary.totalProfit).toBe(0);
  });
});
