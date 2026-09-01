/**
 * SyncService — Orquestrador central de sincronização com APIs externas.
 * Suporta modo dry-run quando as chaves de API não estão configuradas.
 */
import prisma from '../config/database.js';
import {
  getUpcomingFixtures,
  getFinishedFixtures,
  isFootballDryRun,
  type ApiFixture,
} from '../providers/football.provider.js';
import { getSoccerOdds, isOddsDryRun } from '../providers/odds-api.provider.js';

// ── Tipos ──────────────────────────────────────────────────────────────────────

export interface SyncJobStatus {
  jobName: string;
  lastRunAt: Date | null;
  nextRunAt: Date | null;
  lastStatus: 'SUCCESS' | 'PARTIAL' | 'ERROR' | 'NEVER';
  itemsProcessed: number;
  isDryRun: boolean;
  recentLogs: RecentLog[];
}

export interface RecentLog {
  id: string;
  jobName: string;
  status: string;
  itemsOk: number;
  itemsError: number;
  message: string | null;
  startedAt: Date;
  finishedAt: Date | null;
}

export interface SyncResult {
  itemsTotal: number;
  itemsOk: number;
  itemsError: number;
  message: string;
  status: 'SUCCESS' | 'PARTIAL' | 'ERROR';
}

// ── Helper: upsert de time pelo nome ──────────────────────────────────────────

async function upsertTeam(name: string): Promise<string> {
  const team = await prisma.team.upsert({
    where: { name },
    update: {},
    create: { name },
  });
  return team.id;
}

// ── Helper: Gravar log no banco ────────────────────────────────────────────────

async function writeLog(
  jobName: string,
  result: SyncResult,
): Promise<void> {
  await prisma.syncLog.create({
    data: {
      jobName,
      status: result.status,
      itemsTotal: result.itemsTotal,
      itemsOk: result.itemsOk,
      itemsError: result.itemsError,
      message: result.message,
      finishedAt: new Date(),
    },
  });
}

// ── 1. Sync de Partidas (Fixtures) ────────────────────────────────────────────

export async function syncUpcomingFixtures(): Promise<SyncResult> {
  const startedAt = new Date();
  let itemsOk = 0;
  let itemsError = 0;
  const messages: string[] = [];

  try {
    const fixtures = await getUpcomingFixtures(3);
    const total = fixtures.length;

    for (const fixture of fixtures) {
      try {
        const homeTeamId = await upsertTeam(fixture.homeTeam);
        const awayTeamId = await upsertTeam(fixture.awayTeam);

        // Upsert da partida pelo externalId
        const existingByExternal = fixture.externalId
          ? await prisma.match.findFirst({
              where: { externalId: String(fixture.externalId) },
            })
          : null;

        if (existingByExternal) {
          // Atualiza dados existentes
          await prisma.match.update({
            where: { id: existingByExternal.id },
            data: {
              date: new Date(fixture.date),
              competition: fixture.competition,
              stadium: fixture.stadium,
              status: mapStatus(fixture.status),
              homeScore: fixture.homeScore,
              awayScore: fixture.awayScore,
            },
          });
        } else {
          // Cria nova partida
          await prisma.match.create({
            data: {
              homeTeamId,
              awayTeamId,
              date: new Date(fixture.date),
              competition: fixture.competition,
              stadium: fixture.stadium,
              status: mapStatus(fixture.status),
              homeScore: fixture.homeScore,
              awayScore: fixture.awayScore,
              externalId: fixture.externalId ? String(fixture.externalId) : null,
            },
          });
        }

        itemsOk++;
      } catch (err) {
        itemsError++;
        messages.push(`Erro em ${fixture.homeTeam} vs ${fixture.awayTeam}: ${String(err)}`);
      }
    }

    const status: SyncResult['status'] = itemsError === 0 ? 'SUCCESS' : itemsOk > 0 ? 'PARTIAL' : 'ERROR';
    const message = `${itemsOk}/${total} partidas sincronizadas${isFootballDryRun() ? ' [DRY-RUN]' : ''}.${messages.length > 0 ? ' Erros: ' + messages.slice(0, 3).join('; ') : ''}`;
    const result: SyncResult = { itemsTotal: total, itemsOk, itemsError, message, status };

    await writeLog('fixtures', result);
    return result;
  } catch (err) {
    const result: SyncResult = {
      itemsTotal: 0,
      itemsOk: 0,
      itemsError: 1,
      message: `Falha crítica no sync de fixtures: ${String(err)}`,
      status: 'ERROR',
    };
    await writeLog('fixtures', result);
    return result;
  }
}

// ── 2. Sync de Odds ───────────────────────────────────────────────────────────

export async function syncOdds(): Promise<SyncResult> {
  let itemsOk = 0;
  let itemsError = 0;
  const messages: string[] = [];

  try {
    const eventOdds = await getSoccerOdds();
    const total = eventOdds.reduce((acc, e) => acc + e.odds.length, 0);

    // Busca bookmakers existentes ou cria
    const bookmakersInData = [...new Set(eventOdds.flatMap((e) => e.odds.map((o) => o.bookmaker)))];
    const bookmakersMap = new Map<string, string>();

    for (const name of bookmakersInData) {
      const slug = name.toLowerCase().replace(/\s+/g, '-');
      const bk = await prisma.bookmaker.upsert({
        where: { slug },
        update: { active: true },
        create: { name, slug },
      });
      bookmakersMap.set(name, bk.id);
    }

    for (const event of eventOdds) {
      try {
        // Localiza ou cria times
        const homeTeamId = await upsertTeam(event.homeTeam);
        const awayTeamId = await upsertTeam(event.awayTeam);

        // Tenta localizar a partida
        let match = await prisma.match.findFirst({
          where: {
            homeTeamId,
            awayTeamId,
            status: { in: ['SCHEDULED', 'LIVE'] },
          },
        });

        if (!match) {
          // Cria automaticamente a partir dos dados da Odds API
          const commenceDate = event.commenceTime
            ? new Date(event.commenceTime)
            : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

          match = await prisma.match.create({
            data: {
              homeTeamId,
              awayTeamId,
              date: commenceDate,
              competition: 'Brasileirão Série A',
              stadium: '',
              status: 'SCHEDULED',
              externalId: event.externalId || null,
            },
          });
          console.log(`[Sync] ➕ Partida criada: ${event.homeTeam} vs ${event.awayTeam}`);
        }

        for (const odd of event.odds) {
          const bookmakerId = bookmakersMap.get(odd.bookmaker);
          if (!bookmakerId) continue;

          await prisma.odd.upsert({
            where: {
              matchId_bookmakerId_marketType_selection: {
                matchId: match.id,
                bookmakerId,
                marketType: odd.market,
                selection: odd.selection,
              },
            },
            update: { value: odd.value },
            create: {
              matchId: match.id,
              bookmakerId,
              marketType: odd.market,
              selection: odd.selection,
              value: odd.value,
            },
          });
          itemsOk++;
        }

        // Registra timestamp da última sync
        await prisma.match.update({
          where: { id: match.id },
          data: { oddsLastSyncedAt: new Date() },
        });
      } catch (err) {
        itemsError++;
        messages.push(`Erro em ${event.homeTeam} vs ${event.awayTeam}: ${String(err)}`);
      }
    }

    const status: SyncResult['status'] = itemsError === 0 ? 'SUCCESS' : itemsOk > 0 ? 'PARTIAL' : 'ERROR';
    const message = `${itemsOk}/${total} odds sincronizadas${isOddsDryRun() ? ' [DRY-RUN]' : ''}.${messages.length > 0 ? ' Erros: ' + messages.slice(0, 3).join('; ') : ''}`;
    const result: SyncResult = { itemsTotal: total, itemsOk, itemsError, message, status };
    await writeLog('odds', result);
    return result;
  } catch (err) {
    const result: SyncResult = {
      itemsTotal: 0,
      itemsOk: 0,
      itemsError: 1,
      message: `Falha crítica no sync de odds: ${String(err)}`,
      status: 'ERROR',
    };
    await writeLog('odds', result);
    return result;
  }
}

// ── 3. Sync de Resultados (Auto-Settle) ───────────────────────────────────────

export async function syncResults(): Promise<SyncResult> {
  let itemsOk = 0;
  let itemsError = 0;
  const messages: string[] = [];

  try {
    const finished = await getFinishedFixtures();
    const total = finished.length;

    for (const fixture of finished) {
      try {
        if (fixture.homeScore === null || fixture.awayScore === null) continue;

        // Localiza times e partida
        const homeTeam = await prisma.team.findFirst({ where: { name: { contains: fixture.homeTeam, mode: 'insensitive' } } });
        const awayTeam = await prisma.team.findFirst({ where: { name: { contains: fixture.awayTeam, mode: 'insensitive' } } });
        if (!homeTeam || !awayTeam) continue;

        const match = await prisma.match.findFirst({
          where: {
            homeTeamId: homeTeam.id,
            awayTeamId: awayTeam.id,
            status: { notIn: ['FINISHED', 'CANCELLED'] },
          },
        });

        if (!match) continue;

        // Atualiza o status da partida
        await prisma.match.update({
          where: { id: match.id },
          data: {
            status: 'FINISHED',
            homeScore: fixture.homeScore,
            awayScore: fixture.awayScore,
          },
        });

        // Liquida automaticamente as análises não liquidadas desta partida
        const unsettledAnalyses = await prisma.analysis.findMany({
          where: { matchId: match.id, isSettled: false },
        });

        for (const analysis of unsettledAnalyses) {
          const isWin = fixture.homeScore > fixture.awayScore;
          const pnl = isWin ? 100 * (2.0 - 1) : -100; // padrão: odd 2.0, stake 100
          const brierScore = Math.pow(analysis.homeWinProb - (isWin ? 1 : 0), 2);

          await prisma.analysis.update({
            where: { id: analysis.id },
            data: {
              homeScoreFinal: fixture.homeScore,
              awayScoreFinal: fixture.awayScore,
              isSettled: true,
              settledAt: new Date(),
              profitPnl: pnl,
              brierScore,
            },
          });
        }

        itemsOk++;
      } catch (err) {
        itemsError++;
        messages.push(`Erro em ${fixture.homeTeam} vs ${fixture.awayTeam}: ${String(err)}`);
      }
    }

    const status: SyncResult['status'] = itemsError === 0 ? 'SUCCESS' : itemsOk > 0 ? 'PARTIAL' : 'ERROR';
    const message = `${itemsOk}/${total} resultados liquidados${isFootballDryRun() ? ' [DRY-RUN]' : ''}.${messages.length > 0 ? ' Erros: ' + messages.slice(0, 3).join('; ') : ''}`;
    const result: SyncResult = { itemsTotal: total, itemsOk, itemsError, message, status };
    await writeLog('results', result);
    return result;
  } catch (err) {
    const result: SyncResult = {
      itemsTotal: 0,
      itemsOk: 0,
      itemsError: 1,
      message: `Falha crítica no sync de resultados: ${String(err)}`,
      status: 'ERROR',
    };
    await writeLog('results', result);
    return result;
  }
}

// ── 4. Status dos Jobs ────────────────────────────────────────────────────────

export async function getSyncStatus(): Promise<SyncJobStatus[]> {
  const jobNames = ['fixtures', 'odds', 'results'];
  const recentLogs = await prisma.syncLog.findMany({
    orderBy: { startedAt: 'desc' },
    take: 30,
  });

  const statuses: SyncJobStatus[] = jobNames.map((jobName) => {
    const jobLogs = recentLogs.filter((l) => l.jobName === jobName);
    const lastLog = jobLogs[0] ?? null;

    return {
      jobName,
      lastRunAt: lastLog?.startedAt ?? null,
      nextRunAt: null, // calculado no scheduler
      lastStatus: lastLog
        ? (lastLog.status as 'SUCCESS' | 'PARTIAL' | 'ERROR')
        : 'NEVER',
      itemsProcessed: lastLog?.itemsOk ?? 0,
      isDryRun: jobName === 'odds' ? isOddsDryRun() : isFootballDryRun(),
      recentLogs: jobLogs.slice(0, 5).map((l) => ({
        id: l.id,
        jobName: l.jobName,
        status: l.status,
        itemsOk: l.itemsOk,
        itemsError: l.itemsError,
        message: l.message,
        startedAt: l.startedAt,
        finishedAt: l.finishedAt,
      })),
    };
  });

  return statuses;
}

// ── Helper ────────────────────────────────────────────────────────────────────

function mapStatus(status: ApiFixture['status']): 'SCHEDULED' | 'LIVE' | 'FINISHED' | 'CANCELLED' {
  if (status === 'FT' || status === 'AET' || status === 'PEN') return 'FINISHED';
  if (status === 'LIVE') return 'LIVE';
  if (status === 'CANC' || status === 'PST') return 'CANCELLED';
  return 'SCHEDULED';
}
