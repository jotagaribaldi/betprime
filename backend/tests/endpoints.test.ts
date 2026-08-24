import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import express from 'express';
import cors from 'cors';
import type { Server } from 'http';
import { errorHandler } from '../src/middleware/error-handler.js';
import authRoutes from '../src/modules/auth/auth.routes.js';
import teamsRoutes from '../src/modules/teams/teams.routes.js';
import matchesRoutes from '../src/modules/matches/matches.routes.js';
import bookmakersRoutes from '../src/modules/bookmakers/bookmakers.routes.js';
import oddsRoutes from '../src/modules/odds/odds.routes.js';
import predictionsRoutes from '../src/modules/predictions/predictions.routes.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'BetPrime API', version: '1.0.0' });
});

app.use('/api/auth', authRoutes);
app.use('/api/teams', teamsRoutes);
app.use('/api/matches', matchesRoutes);
app.use('/api/bookmakers', bookmakersRoutes);
app.use('/api/odds', oddsRoutes);
app.use('/api/analyses', predictionsRoutes);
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
});

afterAll(async () => {
  await new Promise<void>((resolve) => {
    server.close(() => resolve());
  });
});

describe('Backend API Integration Tests', () => {
  it('GET /api/health deve retornar status ok', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.status).toBe('ok');
    expect(data.service).toBe('BetPrime API');
  });

  it('POST /api/auth/login com credenciais corretas deve retornar JWT token', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@betprime.com',
        password: 'admin123',
      }),
    });

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.token).toBeDefined();
    expect(data.user.email).toBe('admin@betprime.com');
    authToken = data.token;
  });

  it('GET /api/auth/me sem token deve retornar 401', async () => {
    const res = await fetch(`${baseUrl}/api/auth/me`);
    expect(res.status).toBe(401);
  });

  it('GET /api/auth/me com token válido deve retornar dados do usuário', async () => {
    const res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.email).toBe('admin@betprime.com');
  });

  it('GET /api/bookmakers com token deve retornar lista de casas de apostas', async () => {
    const res = await fetch(`${baseUrl}/api/bookmakers`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
    expect(data[0].name).toBeDefined();
  });

  it('GET /api/teams com token deve retornar lista de equipes', async () => {
    const res = await fetch(`${baseUrl}/api/teams`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
  });

  it('POST /api/analyses deve salvar uma nova análise com odds', async () => {
    const bookmakersRes = await fetch(`${baseUrl}/api/bookmakers`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const bookmakers = await bookmakersRes.json();
    const bId = bookmakers[0].id;

    const payload = {
      homeTeamName: 'Grêmio Teste API',
      awayTeamName: 'Internacional Teste API',
      date: new Date().toISOString().split('T')[0],
      competition: 'Campeonato Gaúcho',
      stadium: 'Arena do Grêmio',
      lambdaHome: 1.65,
      lambdaAway: 1.10,
      homeWinProb: 0.48,
      drawProb: 0.27,
      awayWinProb: 0.25,
      totalExpected: 2.75,
      marketsData: { fixture: 'Grêmio x Inter' },
      rankingData: [{ rank: 1, marketLabel: 'Mandante Vence', score: 85 }],
      odds: [
        { bookmakerId: bId, market: '1X2', outcome: 'HOME', oddValue: 2.20 },
        { bookmakerId: bId, market: '1X2', outcome: 'DRAW', oddValue: 3.30 },
        { bookmakerId: bId, market: '1X2', outcome: 'AWAY', oddValue: 3.80 },
      ],
    };

    const res = await fetch(`${baseUrl}/api/analyses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });

    expect(res.status).toBe(201);
    const created = await res.json();
    expect(created.id).toBeDefined();
    expect(created.lambdaHome).toBe(1.65);

    // Test GET /api/analyses/:id
    const fetchOneRes = await fetch(`${baseUrl}/api/analyses/${created.id}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    expect(fetchOneRes.status).toBe(200);
    const fetched = await fetchOneRes.json();
    expect(fetched.id).toBe(created.id);
    expect(fetched.match.homeTeam.name).toBe('Grêmio Teste API');

    // Clean up created analysis
    const delRes = await fetch(`${baseUrl}/api/analyses/${created.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    expect(delRes.status).toBe(204);
  });
});
