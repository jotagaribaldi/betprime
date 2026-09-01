/**
 * Rotas REST para controle manual da sincronização.
 * GET  /api/sync/status  — retorna status de cada job
 * POST /api/sync/fixtures — dispara sync de partidas manualmente
 * POST /api/sync/odds    — dispara sync de odds manualmente
 * POST /api/sync/results — dispara liquidação de resultados manualmente
 */
import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import {
  syncUpcomingFixtures,
  syncOdds,
  syncResults,
  getSyncStatus,
} from './sync.service.js';
import { getNextRunTime } from './sync.scheduler.js';
import { isFootballDryRun } from '../providers/football.provider.js';
import { isOddsDryRun } from '../providers/odds-api.provider.js';

const syncRouter = Router();
syncRouter.use(authMiddleware);

// GET /api/sync/status
syncRouter.get('/status', async (_req, res, next) => {
  try {
    const statuses = await getSyncStatus();

    // Enriquece com as próximas execuções do scheduler
    const enriched = statuses.map((s) => ({
      ...s,
      nextRunAt: getNextRunTime(s.jobName),
    }));

    res.json({
      isDryRunFootball: isFootballDryRun(),
      isDryRunOdds: isOddsDryRun(),
      jobs: enriched,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/sync/fixtures
syncRouter.post('/fixtures', async (_req, res, next) => {
  try {
    const result = await syncUpcomingFixtures();
    res.json({ job: 'fixtures', ...result });
  } catch (err) {
    next(err);
  }
});

// POST /api/sync/odds
syncRouter.post('/odds', async (_req, res, next) => {
  try {
    const result = await syncOdds();
    res.json({ job: 'odds', ...result });
  } catch (err) {
    next(err);
  }
});

// POST /api/sync/results
syncRouter.post('/results', async (_req, res, next) => {
  try {
    const result = await syncResults();
    res.json({ job: 'results', ...result });
  } catch (err) {
    next(err);
  }
});

export default syncRouter;
