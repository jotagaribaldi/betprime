import { describe, it, expect } from 'vitest';
import { calculateModelConfidence } from '../src/models/confidence.js';
import type { TeamData } from '../src/types.js';

function makeTeam(name: string, n: number, withXg = false): TeamData {
  return {
    name,
    recentGames: Array.from({ length: n }, (_, i) => ({
      opponent: `Oponente ${i + 1}`,
      goalsScored: Math.floor(Math.random() * 3),
      goalsConceded: Math.floor(Math.random() * 3),
      isHome: i % 2 === 0,
      competition: 'Test',
      date: new Date(Date.now() - i * 7 * 86400000).toISOString(),
      xg: withXg ? Math.random() * 2 : undefined,
    })),
    absences: [],
  };
}

describe('Model Confidence Score', () => {
  it('should return score between 0 and 100', () => {
    const home = makeTeam('Grêmio', 10);
    const away = makeTeam('São Paulo', 10);
    const result = calculateModelConfidence(home, away);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it('should give higher score for 30-game samples vs 5-game samples', () => {
    const homeSmall = makeTeam('A', 5);
    const awaySmall = makeTeam('B', 5);
    const homeLarge = makeTeam('C', 30);
    const awayLarge = makeTeam('D', 30);

    const smallConf = calculateModelConfidence(homeSmall, awaySmall);
    const largeConf = calculateModelConfidence(homeLarge, awayLarge);
    expect(largeConf.score).toBeGreaterThan(smallConf.score);
  });

  it('should give higher model weight for larger samples', () => {
    const homeSmall = makeTeam('A', 5);
    const awaySmall = makeTeam('B', 5);
    const homeLarge = makeTeam('C', 30);
    const awayLarge = makeTeam('D', 30);

    const smallConf = calculateModelConfidence(homeSmall, awaySmall);
    const largeConf = calculateModelConfidence(homeLarge, awayLarge);
    expect(largeConf.recommendedModelWeight).toBeGreaterThan(smallConf.recommendedModelWeight);
  });

  it('should return model weight in range [0.3, 0.75]', () => {
    const home = makeTeam('A', 20);
    const away = makeTeam('B', 20);
    const conf = calculateModelConfidence(home, away);
    expect(conf.recommendedModelWeight).toBeGreaterThanOrEqual(0.3);
    expect(conf.recommendedModelWeight).toBeLessThanOrEqual(0.75);
  });

  it('should have higher score with xG data', () => {
    const homeNoXg = makeTeam('A', 15, false);
    const awayNoXg = makeTeam('B', 15, false);
    const homeXg = makeTeam('C', 15, true);
    const awayXg = makeTeam('D', 15, true);

    const confNoXg = calculateModelConfidence(homeNoXg, awayNoXg);
    const confXg = calculateModelConfidence(homeXg, awayXg);
    expect(confXg.score).toBeGreaterThan(confNoXg.score);
  });
});
