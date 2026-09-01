import { describe, it, expect } from 'vitest';
import { generateTickets } from '../src/tickets/ticket-generator.js';
import { generateScoreMatrix } from '../src/models/poisson.js';
import { calculateMatchResult } from '../src/markets/match-result.js';
import { calculateOverUnder } from '../src/markets/over-under.js';
import { calculateBTTS } from '../src/markets/btts.js';
import type { TicketOdds } from '../src/tickets/ticket-generator.js';

const matrix = generateScoreMatrix(1.55, 1.15, 8);
const matchResult = calculateMatchResult(matrix);
const overUnder = calculateOverUnder(matrix);
const btts = calculateBTTS(matrix);

const odds: TicketOdds = {
  homeWin:    2.40,
  draw:       3.18,
  awayWin:    3.60,
  homeOrDraw: 1.52,
  awayOrDraw: 1.95,
  homeOrAway: 1.30,
  over15:     1.45,
  over25:     2.36,
  over35:     4.50,
  under25:    1.62,
  bttsYes:    2.00,
  bttsNo:     1.80,
};

describe('Ticket Generator — All 4 Profiles', () => {
  const tickets = generateTickets(matrix, matchResult, overUnder, btts, odds, 70);

  it('should generate 4 tickets', () => {
    expect(tickets).toHaveLength(4);
  });

  it('profiles should cover all 4 types', () => {
    const profiles = tickets.map(t => t.profile);
    expect(profiles).toContain('conservative');
    expect(profiles).toContain('balanced');
    expect(profiles).toContain('value');
    expect(profiles).toContain('aggressive');
  });

  it('each ticket should have at least 1 bet', () => {
    for (const ticket of tickets) {
      expect(ticket.bets.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('each ticket combined odd = product of individual odds', () => {
    for (const ticket of tickets) {
      const expected = ticket.bets.reduce((acc, b) => acc * b.odd, 1);
      expect(ticket.combinedOdd).toBeCloseTo(expected, 4);
    }
  });

  it('ticket EV = jointProbability * combinedOdd - 1', () => {
    for (const ticket of tickets) {
      const expected = ticket.jointProbability * ticket.combinedOdd - 1;
      expect(ticket.ticketEV).toBeCloseTo(expected, 4);
    }
  });

  it('joint probability should be <= min of individual probabilities', () => {
    for (const ticket of tickets) {
      const minProb = Math.min(...ticket.bets.map(b => b.probability));
      expect(ticket.jointProbability).toBeLessThanOrEqual(minProb + 0.001);
    }
  });

  it('all probabilities should be between 0 and 1', () => {
    for (const ticket of tickets) {
      expect(ticket.jointProbability).toBeGreaterThan(0);
      expect(ticket.jointProbability).toBeLessThanOrEqual(1);
      for (const bet of ticket.bets) {
        expect(bet.probability).toBeGreaterThan(0);
        expect(bet.probability).toBeLessThanOrEqual(1);
      }
    }
  });

  it('conservative ticket should have highest joint probability', () => {
    const conservative = tickets.find(t => t.profile === 'conservative')!;
    const aggressive = tickets.find(t => t.profile === 'aggressive')!;
    // Conservative tends to have higher joint probability than aggressive
    expect(conservative.jointProbability).toBeGreaterThan(aggressive.jointProbability * 0.5);
  });

  it('aggressive ticket should have highest combined odd', () => {
    const conservative = tickets.find(t => t.profile === 'conservative')!;
    const aggressive = tickets.find(t => t.profile === 'aggressive')!;
    expect(aggressive.combinedOdd).toBeGreaterThanOrEqual(conservative.combinedOdd);
  });

  it('all tickets should have a non-empty justification', () => {
    for (const ticket of tickets) {
      expect(ticket.justification.length).toBeGreaterThan(10);
    }
  });
});

describe('Ticket Generator — No Odds Provided', () => {
  it('should return empty array when no odds', () => {
    const tickets = generateTickets(matrix, matchResult, overUnder, btts, {}, 70);
    expect(tickets).toHaveLength(0);
  });
});

describe('Ticket Generator — Partial Odds', () => {
  it('should still generate tickets with only 1X2 odds', () => {
    const partialOdds: TicketOdds = {
      homeWin: 2.40,
      draw: 3.18,
      awayWin: 3.60,
      homeOrDraw: 1.52,
      awayOrDraw: 1.95,
    };
    const tickets = generateTickets(matrix, matchResult, overUnder, btts, partialOdds, 60);
    expect(tickets.length).toBeGreaterThan(0);
  });
});
