import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { errorHandler } from './middleware/error-handler.js';

// Routes
import authRoutes from './modules/auth/auth.routes.js';
import teamsRoutes from './modules/teams/teams.routes.js';
import matchesRoutes from './modules/matches/matches.routes.js';
import bookmakersRoutes from './modules/bookmakers/bookmakers.routes.js';
import oddsRoutes from './modules/odds/odds.routes.js';
import predictionsRoutes from './modules/predictions/predictions.routes.js';
import { settleRouter, backtestRouter } from './modules/backtest/backtest.routes.js';
import syncRouter from './sync/sync.routes.js';
import { startSyncScheduler } from './sync/sync.scheduler.js';



const app = express();

// ---- Global Middleware ----
app.use(cors({ origin: config.corsOrigins, credentials: true }));
app.use(express.json({ limit: '5mb' }));

// ---- Health Check ----
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'BetPrime API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// ---- API Routes ----
app.use('/api/auth', authRoutes);
app.use('/api/teams', teamsRoutes);
app.use('/api/matches', matchesRoutes);
app.use('/api/bookmakers', bookmakersRoutes);
app.use('/api/odds', oddsRoutes);
app.use('/api/analyses', predictionsRoutes);
app.use('/api/analyses', settleRouter);
app.use('/api/backtest', backtestRouter);
app.use('/api/sync', syncRouter);


// ---- 404 ----
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

// ---- Error Handler ----
app.use(errorHandler);

// ---- Start Server ----
app.listen(config.port, () => {
  console.log(`
╔══════════════════════════════════════════╗
║  ⚡ BetPrime API v1.0.0                  ║
║  🚀 Porta: ${config.port}                          ║
║  📊 Motor Estatístico Fase 6             ║
║  🔗 Sync de APIs Externas Ativo          ║
╚══════════════════════════════════════════╝
  `);
  startSyncScheduler();
});

export default app;
