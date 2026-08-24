import { describe, it, expect } from 'vitest';
import { impliedProbability, probabilityToOdd, impliedProbabilities } from '../src/odds/implied-prob.js';
import { removeOverround, calculateOverround } from '../src/odds/overround.js';
import { fairOdd, compareFairOdd } from '../src/odds/fair-odds.js';
import { calculateConsensus } from '../src/odds/consensus.js';
import { calculateEV, evCategoryLabel } from '../src/evaluation/ev.js';
import { calculateValueEdge } from '../src/evaluation/value-edge.js';
import { calculateKelly } from '../src/evaluation/kelly.js';
import { rankMarkets, assessRisk } from '../src/evaluation/ranking.js';
import type { MarketEvaluation } from '../src/evaluation/ranking.js';

// ---- Implied Probability ----
describe('Implied Probability', () => {
  it('converte odd decimal para probabilidade', () => {
    expect(impliedProbability(2.0)).toBeCloseTo(0.5);
    expect(impliedProbability(4.0)).toBeCloseTo(0.25);
    expect(impliedProbability(1.5)).toBeCloseTo(0.6667, 3);
  });

  it('converte probabilidade para odd', () => {
    expect(probabilityToOdd(0.5)).toBeCloseTo(2.0);
    expect(probabilityToOdd(0.25)).toBeCloseTo(4.0);
  });

  it('array de odds', () => {
    const probs = impliedProbabilities([2.40, 3.18, 3.60]);
    expect(probs.length).toBe(3);
    expect(probs[0]).toBeCloseTo(0.4167, 3);
  });
});

// ---- Overround ----
describe('Overround', () => {
  it('detecta margem corretamente em 1X2', () => {
    // Odds com ~5% de margem
    const result = removeOverround([2.40, 3.18, 3.60]);
    expect(result.overround).toBeGreaterThan(1);
    expect(result.marginPercent).toBeGreaterThan(0);
    expect(result.marginPercent).toBeLessThan(15);

    // Fair probs somam 1
    const fairSum = result.fairProbabilities.reduce((s, p) => s + p, 0);
    expect(fairSum).toBeCloseTo(1.0, 3);
  });

  it('calcula overround', () => {
    const or = calculateOverround([2.40, 3.18, 3.60]);
    expect(or).toBeGreaterThan(1);
  });
});

// ---- Fair Odds ----
describe('Fair Odds', () => {
  it('calcula odd justa', () => {
    expect(fairOdd(0.5)).toBeCloseTo(2.0);
    expect(fairOdd(0.4)).toBeCloseTo(2.5);
  });

  it('detecta value corretamente', () => {
    // Modelo diz 50%, odd disponível 2.20 (fair seria 2.0) → value
    const result = compareFairOdd(0.5, 2.20);
    expect(result.hasValue).toBe(true);
    expect(result.oddsEdge).toBeCloseTo(0.20);
  });

  it('detecta ausência de value', () => {
    // Modelo diz 50%, odd disponível 1.80 → sem value
    const result = compareFairOdd(0.5, 1.80);
    expect(result.hasValue).toBe(false);
    expect(result.oddsEdge).toBeLessThan(0);
  });
});

// ---- Consensus ----
describe('Consensus', () => {
  it('calcula consenso entre casas', () => {
    const result = calculateConsensus([
      { bookmaker: 'Bet365', odd: 2.40 },
      { bookmaker: 'Betano', odd: 2.35 },
      { bookmaker: 'Pinnacle', odd: 2.45 },
      { bookmaker: 'Betfair', odd: 2.38 },
    ]);
    expect(result.bookmakerCount).toBe(4);
    expect(result.bestOdd.odd).toBe(2.45);
    expect(result.worstOdd.odd).toBe(2.35);
    expect(result.medianOdd).toBeGreaterThan(2.3);
    expect(result.medianOdd).toBeLessThan(2.5);
    expect(result.stdDeviation).toBeLessThan(0.1);
  });
});

// ---- EV ----
describe('Expected Value (EV)', () => {
  it('EV positivo com edge forte', () => {
    // Modelo: 50%, Odd: 2.30 → EV = 0.50×2.30 - 1 = +15%
    const result = calculateEV(0.50, 2.30);
    expect(result.ev).toBeCloseTo(0.15, 2);
    expect(result.evPercent).toBeCloseTo(15.0, 1);
    expect(result.category).toBe('STRONG_VALUE');
  });

  it('EV negativo sem value', () => {
    // Modelo: 40%, Odd: 2.00 → EV = 0.40×2.00 - 1 = -20%
    const result = calculateEV(0.40, 2.00);
    expect(result.ev).toBeCloseTo(-0.20, 2);
    expect(result.category).toBe('NO_VALUE');
  });

  it('EV marginal', () => {
    // Modelo: 45%, Odd: 2.30 → EV = 0.45×2.30 - 1 = +3.5%
    const result = calculateEV(0.45, 2.30);
    expect(result.ev).toBeCloseTo(0.035, 2);
    expect(result.category).toBe('MARGINAL_VALUE');
  });

  it('label correto', () => {
    expect(evCategoryLabel('STRONG_VALUE')).toContain('FORTE');
    expect(evCategoryLabel('NO_VALUE')).toContain('SEM VALUE');
  });
});

// ---- Value Edge ----
describe('Value Edge', () => {
  it('detecta edge mínimo com valor', () => {
    const result = calculateValueEdge(0.50, 0.42, 2.40);
    expect(result.valueEdgePP).toBeCloseTo(0.08, 2);
    expect(result.ev).toBeCloseTo(0.20, 1);
    expect(result.hasMinimumEdge).toBe(true);
  });

  it('rejeita edge insuficiente', () => {
    const result = calculateValueEdge(0.43, 0.42, 2.35);
    expect(result.valueEdgePP).toBeLessThan(0.02);
    expect(result.hasMinimumEdge).toBe(false);
  });
});

// ---- Kelly ----
describe('Kelly Criterion', () => {
  it('calcula kelly com edge positivo', () => {
    // prob=50%, odd=2.30 → b=1.30, f*=(1.30×0.50 - 0.50)/1.30 = 0.115
    const result = calculateKelly(0.50, 2.30, {
      bankroll: 1000,
      kellyFraction: 'quarter',
      maxStakePercent: 0.05,
    });
    expect(result.hasEdge).toBe(true);
    expect(result.fullKelly).toBeGreaterThan(0);
    expect(result.quarterKelly).toBeLessThan(result.fullKelly);
    expect(result.cappedStake).toBeLessThanOrEqual(50); // 5% de 1000
  });

  it('kelly zero quando sem edge', () => {
    // prob=40%, odd=2.00 → sem edge
    const result = calculateKelly(0.40, 2.00);
    expect(result.hasEdge).toBe(false);
    expect(result.fullKelly).toBe(0);
    expect(result.suggestedStake).toBe(0);
  });
});

// ---- Ranking ----
describe('Ranking', () => {
  it('ranqueia mercados corretamente', () => {
    const evaluations: MarketEvaluation[] = [
      { marketName: '1X2_home', marketLabel: 'Vitória Mandante', modelProbability: 0.55, marketProbability: 0.42, odd: 2.40, bookmaker: 'Bet365' },
      { marketName: 'over_2.5', marketLabel: 'Over 2.5', modelProbability: 0.52, marketProbability: 0.50, odd: 1.90, bookmaker: 'Betano' },
      { marketName: 'btts_yes', marketLabel: 'BTTS Sim', modelProbability: 0.38, marketProbability: 0.45, odd: 1.85, bookmaker: 'Pinnacle' },
    ];

    const ranked = rankMarkets(evaluations);
    expect(ranked.length).toBe(3);
    expect(ranked[0].rank).toBe(1);
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);

    // Value bet forte deve ser ranked primeiro
    expect(ranked[0].marketName).toBe('1X2_home');
    expect(ranked[0].evCategory).toBe('STRONG_VALUE');
  });

  it('avalia risco corretamente', () => {
    expect(assessRisk(0.6)).toBe('low');
    expect(assessRisk(0.4)).toBe('medium');
    expect(assessRisk(0.2)).toBe('high');
  });
});
