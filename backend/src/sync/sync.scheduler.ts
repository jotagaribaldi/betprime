/**
 * SyncScheduler — Cron jobs para sincronização automática com APIs externas.
 * Gerencia os intervalos de execução e expõe as próximas execuções.
 */
import cron from 'node-cron';
import { config } from '../config/env.js';
import {
  syncUpcomingFixtures,
  syncOdds,
  syncResults,
} from './sync.service.js';

// ── Estado interno dos jobs (próxima execução estimada) ────────────────────────

const nextRunTimes: Record<string, Date | null> = {
  fixtures: null,
  odds: null,
  results: null,
};

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

function addHours(date: Date, hours: number): Date {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}

export function getNextRunTime(jobName: string): Date | null {
  return nextRunTimes[jobName] ?? null;
}

// ── Wrappers com log de tempo ─────────────────────────────────────────────────

async function runFixturesSync() {
  console.log('[Sync] ▶ Iniciando sync de partidas...');
  const result = await syncUpcomingFixtures();
  console.log(`[Sync] ✅ Fixtures: ${result.message}`);
  nextRunTimes.fixtures = addHours(new Date(), config.syncFixturesIntervalHours);
}

async function runOddsSync() {
  console.log('[Sync] ▶ Iniciando sync de odds...');
  const result = await syncOdds();
  console.log(`[Sync] ✅ Odds: ${result.message}`);
  nextRunTimes.odds = addMinutes(new Date(), config.syncOddsInterval);
}

async function runResultsSync() {
  console.log('[Sync] ▶ Iniciando sync de resultados...');
  const result = await syncResults();
  console.log(`[Sync] ✅ Results: ${result.message}`);
  nextRunTimes.results = addMinutes(new Date(), 5);
}

// ── Inicialização dos cron jobs ───────────────────────────────────────────────

export function startSyncScheduler(): void {
  if (!config.syncEnabled) {
    console.log('[Sync] ⏸  Cron jobs desabilitados (SYNC_ENABLED=false).');
    return;
  }

  console.log('[Sync] 🚀 Iniciando scheduler de sincronização...');

  // Sync de partidas — a cada N horas (padrão: 6h)
  const fixturesCron = config.syncFixturesIntervalHours >= 1
    ? `0 */${config.syncFixturesIntervalHours} * * *`
    : '0 */6 * * *';

  cron.schedule(fixturesCron, runFixturesSync);
  nextRunTimes.fixtures = addHours(new Date(), config.syncFixturesIntervalHours);
  console.log(`[Sync]  📅 Fixtures: ${fixturesCron}`);

  // Sync de odds — a cada N minutos (padrão: 15min)
  const oddsCron = config.syncOddsInterval >= 1
    ? `*/${config.syncOddsInterval} * * * *`
    : '*/15 * * * *';

  cron.schedule(oddsCron, runOddsSync);
  nextRunTimes.odds = addMinutes(new Date(), config.syncOddsInterval);
  console.log(`[Sync]  📈 Odds: ${oddsCron}`);

  // Sync de resultados — a cada 5 minutos
  cron.schedule('*/5 * * * *', runResultsSync);
  nextRunTimes.results = addMinutes(new Date(), 5);
  console.log(`[Sync]  🏁 Results: */5 * * * *`);

  // Executa uma sync inicial ao iniciar
  setTimeout(() => {
    runFixturesSync().catch(console.error);
    runOddsSync().catch(console.error);
  }, 5000); // aguarda 5s para o banco estar pronto
}
