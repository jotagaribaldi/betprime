import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import express from 'express';
import cors from 'cors';
import type { Server } from 'http';
import { errorHandler } from '../src/middleware/error-handler.js';
import authRoutes from '../src/modules/auth/auth.routes.js';
import predictionsRoutes from '../src/modules/predictions/predictions.routes.js';
import { settleRouter, backtestRouter } from '../src/modules/backtest/backtest.routes.js';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/analyses', predictionsRoutes);
app.use('/api/analyses', settleRouter);
app.use('/api/backtest', backtestRouter);
app.use(errorHandler);


let server: Server;
let baseUrl: string;
let authToken = '';

beforeAll(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      if (typeof addr === 'object' && addr !== null) {
        baseUrl = `http://localhost:${addr.port}`;
      }
      resolve();
    });
  });

  // Login
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@betprime.com', password: 'admin123' }),
  });
  const data = await res.json();
  authToken = data.token;
});

afterAll(async () => {
  await new Promise<void>((resolve) => {
    server.close(() => resolve());
  });
});

describe('Phase 5 Backtest API Integration Tests', () => {

  let testAnalysisId = '';

  it('POST /api/analyses deve criar uma análise para teste de liquidação', async () => {
    const res = await fetch(`${baseUrl}/api/analyses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        homeTeamName: 'Grêmio Settle Test',
        awayTeamName: 'Juventude Settle Test',
        lambdaHome: 1.80,
        lambdaAway: 0.90,
        homeWinProb: 0.55,
        drawProb: 0.25,
        awayWinProb: 0.20,
        totalExpected: 2.70,
      }),
    });

    expect(res.status).toBe(201);
    const created = await res.json();
    expect(created.id).toBeDefined();
    testAnalysisId = created.id;
  });

  it('POST /api/analyses/:id/settle deve liquidar a análise com placar final', async () => {
    const res = await fetch(`${baseUrl}/api/analyses/${testAnalysisId}/settle`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        homeScoreFinal: 2,
        awayScoreFinal: 0,
        placedOdd: 1.85,
        closingOdds: { home: 1.75, draw: 3.40, away: 4.50 },
        stake: 100,
      }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.isWin).toBe(true);
    expect(body.pnl).toBeCloseTo(85, 5);
    expect(body.clvPercent).toBeGreaterThan(0);
  });

  it('GET /api/backtest/metrics deve retornar métricas agregadas', async () => {
    const res = await fetch(`${baseUrl}/api/backtest/metrics`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    expect(res.status).toBe(200);
    const summary = await res.json();
    expect(summary.totalBets).toBeGreaterThanOrEqual(1);
    expect(summary.equityCurve).toBeDefined();
  });

  it('GET /api/backtest/history deve retornar lista de análises liquidadas', async () => {
    const res = await fetch(`${baseUrl}/api/backtest/history`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    expect(res.status).toBe(200);
    const history = await res.json();
    expect(Array.isArray(history)).toBe(true);
    expect(history.length).toBeGreaterThanOrEqual(1);

    // Clean up
    await fetch(`${baseUrl}/api/analyses/${testAnalysisId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
  });
});
