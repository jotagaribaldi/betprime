// ============================================================
// BetPrime — Testes do Motor Estatístico
// Fixture: Grêmio x São Paulo (conforme firststeps.md)
// ============================================================

import { describe, it, expect } from 'vitest';
import {
  factorial, poissonPMF, poissonDistribution, generateScoreMatrix, matrixSum,
} from '../src/models/poisson.js';
import { calculateLambdas } from '../src/models/lambda-calculator.js';
import { calculateMatchResult } from '../src/markets/match-result.js';
import { calculateOverUnder } from '../src/markets/over-under.js';
import { calculateBTTS } from '../src/markets/btts.js';
import { calculateDoubleChance } from '../src/markets/double-chance.js';
import { calculateExactScores } from '../src/markets/exact-score.js';
import { runAnalysis } from '../src/engine.js';
import type { TeamData, H2HData, AnalysisConfig } from '../src/types.js';
import { DEFAULT_CONFIG } from '../src/types.js';

// ---- Poisson Tests ----
describe('Poisson', () => {
  it('factorial correto para valores conhecidos', () => {
    expect(factorial(0)).toBe(1);
    expect(factorial(1)).toBe(1);
    expect(factorial(5)).toBe(120);
    expect(factorial(10)).toBe(3628800);
  });

  it('PMF retorna valores válidos', () => {
    const p0 = poissonPMF(0, 1.5);
    const p1 = poissonPMF(1, 1.5);
    const p2 = poissonPMF(2, 1.5);
    expect(p0).toBeGreaterThan(0);
    expect(p1).toBeGreaterThan(0);
    expect(p2).toBeGreaterThan(0);
    // P(0) para lambda=1.5 = e^(-1.5) ≈ 0.2231
    expect(p0).toBeCloseTo(0.2231, 3);
  });

  it('PMF soma ≈ 1 para distribuição completa', () => {
    const dist = poissonDistribution(2.5, 15);
    const sum = dist.reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1.0, 4);
  });

  it('matrix tem soma ≈ 1 após normalização', () => {
    const matrix = generateScoreMatrix(1.55, 1.15, 8);
    expect(matrixSum(matrix)).toBeCloseTo(1.0, 6);
  });

  it('matrix tem dimensões corretas', () => {
    const matrix = generateScoreMatrix(1.5, 1.2, 8);
    expect(matrix.length).toBe(9); // 0-8
    expect(matrix[0].length).toBe(9);
  });
});

// ---- Fixture Grêmio x São Paulo ----
describe('Fixture: Grêmio x São Paulo', () => {
  // Dados do firststeps.md (seção 32):
  // Grêmio últimos 10: 13 marcados, 15 sofridos
  // São Paulo últimos 10: 10 marcados, 14 sofridos
  const gremioGames = [
    { opponent: 'Oponente 1', goalsScored: 2, goalsConceded: 1, isHome: true, competition: 'Brasileirão', date: '2026-07-01' },
    { opponent: 'Oponente 2', goalsScored: 1, goalsConceded: 2, isHome: false, competition: 'Brasileirão', date: '2026-07-04' },
    { opponent: 'Oponente 3', goalsScored: 0, goalsConceded: 1, isHome: true, competition: 'Brasileirão', date: '2026-07-08' },
    { opponent: 'Oponente 4', goalsScored: 2, goalsConceded: 0, isHome: false, competition: 'Brasileirão', date: '2026-07-11' },
    { opponent: 'Oponente 5', goalsScored: 1, goalsConceded: 2, isHome: true, competition: 'Brasileirão', date: '2026-07-15' },
    { opponent: 'Oponente 6', goalsScored: 3, goalsConceded: 1, isHome: false, competition: 'Brasileirão', date: '2026-07-18' },
    { opponent: 'Oponente 7', goalsScored: 1, goalsConceded: 3, isHome: true, competition: 'Brasileirão', date: '2026-07-22' },
    { opponent: 'Oponente 8', goalsScored: 0, goalsConceded: 2, isHome: false, competition: 'Brasileirão', date: '2026-07-25' },
    { opponent: 'Oponente 9', goalsScored: 2, goalsConceded: 1, isHome: true, competition: 'Brasileirão', date: '2026-07-29' },
    { opponent: 'Oponente 10', goalsScored: 1, goalsConceded: 2, isHome: false, competition: 'Brasileirão', date: '2026-08-01' },
  ]; // Total: 13 marcados, 15 sofridos

  const saopauloGames = [
    { opponent: 'Oponente A', goalsScored: 1, goalsConceded: 2, isHome: true, competition: 'Brasileirão', date: '2026-07-01' },
    { opponent: 'Oponente B', goalsScored: 0, goalsConceded: 1, isHome: false, competition: 'Brasileirão', date: '2026-07-04' },
    { opponent: 'Oponente C', goalsScored: 2, goalsConceded: 1, isHome: true, competition: 'Brasileirão', date: '2026-07-08' },
    { opponent: 'Oponente D', goalsScored: 1, goalsConceded: 2, isHome: false, competition: 'Brasileirão', date: '2026-07-11' },
    { opponent: 'Oponente E', goalsScored: 0, goalsConceded: 1, isHome: true, competition: 'Brasileirão', date: '2026-07-15' },
    { opponent: 'Oponente F', goalsScored: 2, goalsConceded: 2, isHome: false, competition: 'Brasileirão', date: '2026-07-18' },
    { opponent: 'Oponente G', goalsScored: 1, goalsConceded: 1, isHome: true, competition: 'Brasileirão', date: '2026-07-22' },
    { opponent: 'Oponente H', goalsScored: 1, goalsConceded: 2, isHome: false, competition: 'Brasileirão', date: '2026-07-25' },
    { opponent: 'Oponente I', goalsScored: 1, goalsConceded: 0, isHome: true, competition: 'Brasileirão', date: '2026-07-29' },
    { opponent: 'Oponente J', goalsScored: 1, goalsConceded: 2, isHome: false, competition: 'Brasileirão', date: '2026-08-01' },
  ]; // Total: 10 marcados, 14 sofridos

  const homeTeam: TeamData = { name: 'Grêmio', recentGames: gremioGames, absences: [] };
  const awayTeam: TeamData = { name: 'São Paulo', recentGames: saopauloGames, absences: [] };

  const h2h: H2HData = {
    currentHomeTeam: 'Grêmio',
    matches: [
      { homeGoals: 2, awayGoals: 1, homeTeam: 'Grêmio', competition: 'Brasileirão', date: '2026-05-01' },
      { homeGoals: 1, awayGoals: 2, homeTeam: 'São Paulo', competition: 'Brasileirão', date: '2026-03-15' },
      { homeGoals: 0, awayGoals: 1, homeTeam: 'Grêmio', competition: 'Copa do Brasil', date: '2025-11-20' },
      { homeGoals: 3, awayGoals: 1, homeTeam: 'São Paulo', competition: 'Brasileirão', date: '2025-08-10' },
      { homeGoals: 1, awayGoals: 2, homeTeam: 'Grêmio', competition: 'Brasileirão', date: '2025-05-05' },
    ],
  }; // Grêmio: 5 gols no H2H, São Paulo: 7 gols

  const config: AnalysisConfig = { ...DEFAULT_CONFIG, gamesCount: 10 };

  it('produz lambdas razoáveis próximos ao esperado', () => {
    const result = calculateLambdas(homeTeam, awayTeam, h2h, config);
    // Esperado: λ Grêmio ≈ 1.55, λ São Paulo ≈ 1.15
    // Aceitamos range mais amplo pois os pesos temporais e H2H afetam
    expect(result.lambdaHome).toBeGreaterThan(0.8);
    expect(result.lambdaHome).toBeLessThan(2.5);
    expect(result.lambdaAway).toBeGreaterThan(0.5);
    expect(result.lambdaAway).toBeLessThan(2.0);
    expect(result.expectedTotalGoals).toBeGreaterThan(1.5);
    expect(result.expectedTotalGoals).toBeLessThan(4.5);
  });

  it('1X2 com probabilidades razoáveis', () => {
    const lambdas = calculateLambdas(homeTeam, awayTeam, h2h, config);
    const matrix = generateScoreMatrix(lambdas.lambdaHome, lambdas.lambdaAway, 8);
    const result = calculateMatchResult(matrix);

    // Esperado: Grêmio ≈ 46%, Empate ≈ 25%, SP ≈ 28%
    expect(result.homeWin).toBeGreaterThan(0.25);
    expect(result.homeWin).toBeLessThan(0.65);
    expect(result.draw).toBeGreaterThan(0.15);
    expect(result.draw).toBeLessThan(0.40);
    expect(result.awayWin).toBeGreaterThan(0.10);
    expect(result.awayWin).toBeLessThan(0.45);
    // Soma = 1
    expect(result.homeWin + result.draw + result.awayWin).toBeCloseTo(1.0, 6);
  });

  it('Over/Under com valores razoáveis', () => {
    const lambdas = calculateLambdas(homeTeam, awayTeam, h2h, config);
    const matrix = generateScoreMatrix(lambdas.lambdaHome, lambdas.lambdaAway, 8);
    const ou = calculateOverUnder(matrix);

    const o15 = ou.find(x => x.line === 1.5)!;
    const o25 = ou.find(x => x.line === 2.5)!;
    const o35 = ou.find(x => x.line === 3.5)!;

    // Esperado: Over 1.5 ≈ 75%, Over 2.5 ≈ 50%, Over 3.5 ≈ 29%
    expect(o15.over).toBeGreaterThan(0.55);
    expect(o15.over).toBeLessThan(0.90);
    expect(o25.over).toBeGreaterThan(0.30);
    expect(o25.over).toBeLessThan(0.70);
    expect(o35.over).toBeGreaterThan(0.10);
    expect(o35.over).toBeLessThan(0.50);

    // over + under = 1 para cada linha
    for (const entry of ou) {
      expect(entry.over + entry.under).toBeCloseTo(1.0, 6);
    }
  });

  it('BTTS com valor razoável', () => {
    const lambdas = calculateLambdas(homeTeam, awayTeam, h2h, config);
    const matrix = generateScoreMatrix(lambdas.lambdaHome, lambdas.lambdaAway, 8);
    const btts = calculateBTTS(matrix);

    // Esperado: BTTS ≈ 54%
    expect(btts.yes).toBeGreaterThan(0.30);
    expect(btts.yes).toBeLessThan(0.75);
    expect(btts.yes + btts.no).toBeCloseTo(1.0, 6);
  });

  it('Dupla Chance com valores consistentes', () => {
    const lambdas = calculateLambdas(homeTeam, awayTeam, h2h, config);
    const matrix = generateScoreMatrix(lambdas.lambdaHome, lambdas.lambdaAway, 8);
    const mr = calculateMatchResult(matrix);
    const dc = calculateDoubleChance(mr);

    expect(dc.homeOrDraw).toBeCloseTo(mr.homeWin + mr.draw, 6);
    expect(dc.awayOrDraw).toBeCloseTo(mr.draw + mr.awayWin, 6);
    expect(dc.homeOrAway).toBeCloseTo(mr.homeWin + mr.awayWin, 6);
  });

  it('Placares exatos ordenados e com soma <= 1', () => {
    const lambdas = calculateLambdas(homeTeam, awayTeam, h2h, config);
    const matrix = generateScoreMatrix(lambdas.lambdaHome, lambdas.lambdaAway, 8);
    const scores = calculateExactScores(matrix, 10);

    expect(scores.length).toBe(10);
    // Verificar ordenação
    for (let i = 1; i < scores.length; i++) {
      expect(scores[i].probability).toBeLessThanOrEqual(scores[i - 1].probability);
    }
    // Soma não pode ser > 1
    const sum = scores.reduce((s, x) => s + x.probability, 0);
    expect(sum).toBeLessThanOrEqual(1.0);
  });

  it('runAnalysis produz resultado completo', () => {
    const result = runAnalysis(homeTeam, awayTeam, h2h, config, {
      date: '2026-08-15',
      competition: 'Brasileirão',
      stadium: 'Arena do Grêmio',
    });

    expect(result.homeTeam).toBe('Grêmio');
    expect(result.awayTeam).toBe('São Paulo');
    expect(result.lambdas.lambdaHome).toBeGreaterThan(0);
    expect(result.scoreMatrix.length).toBe(9);
    expect(result.markets.matchResult.homeWin + result.markets.matchResult.draw + result.markets.matchResult.awayWin).toBeCloseTo(1.0, 6);
    expect(result.markets.overUnder.length).toBe(6);
    expect(result.markets.btts.yes + result.markets.btts.no).toBeCloseTo(1.0, 6);
    expect(result.markets.exactScores.length).toBeGreaterThan(0);
  });
});
