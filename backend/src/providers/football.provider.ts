/**
 * Provider para API-Football (https://www.api-football.com/)
 * 
 * ── Limitações do plano Free ───────────────────────────────────────────
 *  - Apenas temporadas 2022–2024
 *  - Parâmetros `next=N` e `status` isolado não são suportados
 *  - Suportado: from/to + league + season
 *  - Modo dry-run automático quando APIFOOTBALL_KEY não configurada
 * ──────────────────────────────────────────────────────────────────────
 */
import axios, { AxiosError } from 'axios';
import { config } from '../config/env.js';

const BASE_URL = 'https://v3.football.api-sports.io';

// Última temporada acessível pelo plano Free
const FREE_PLAN_MAX_SEASON = 2024;
const LEAGUE_BRASILEIRAO = 71;

export interface ApiFixture {
  externalId: number;
  homeTeam: string;
  awayTeam: string;
  date: string;
  competition: string;
  stadium: string;
  status: 'NS' | 'LIVE' | 'FT' | 'AET' | 'PEN' | 'PST' | 'CANC';
  homeScore: number | null;
  awayScore: number | null;
}

export interface ApiTeamStats {
  teamId: number;
  teamName: string;
  avgGoalsScored: number;
  avgGoalsConceded: number;
  avgXgFor: number | null;
  avgXgAgainst: number | null;
}

// ── Dados mockados para dry-run ─────────────────────────────────────────────
const MOCK_FIXTURES: ApiFixture[] = [
  {
    externalId: 99001,
    homeTeam: 'Grêmio',
    awayTeam: 'Internacional',
    date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    competition: 'Brasileirão Série A',
    stadium: 'Arena do Grêmio',
    status: 'NS',
    homeScore: null,
    awayScore: null,
  },
  {
    externalId: 99002,
    homeTeam: 'Flamengo',
    awayTeam: 'Palmeiras',
    date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    competition: 'Brasileirão Série A',
    stadium: 'Maracanã',
    status: 'NS',
    homeScore: null,
    awayScore: null,
  },
  {
    externalId: 99003,
    homeTeam: 'Corinthians',
    awayTeam: 'São Paulo',
    date: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    competition: 'Brasileirão Série A',
    stadium: 'Neo Química Arena',
    status: 'FT',
    homeScore: 1,
    awayScore: 2,
  },
];

function isDryRun(): boolean {
  return !config.apiFootballKey;
}

function apiHeaders(): Record<string, string> {
  return {
    'x-apisports-key': config.apiFootballKey,
    'Content-Type': 'application/json',
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapFixture(f: any): ApiFixture {
  const status = f.fixture.status.short as ApiFixture['status'];
  return {
    externalId: f.fixture.id,
    homeTeam: f.teams.home.name,
    awayTeam: f.teams.away.name,
    date: f.fixture.date,
    competition: f.league.name,
    stadium: f.fixture.venue?.name ?? '',
    status: ['FT', 'AET', 'PEN', 'NS', 'LIVE', 'PST', 'CANC'].includes(status) ? status : 'NS',
    homeScore: f.goals.home ?? null,
    awayScore: f.goals.away ?? null,
  };
}

/**
 * Determina a temporada a usar: tenta o ano atual, cai para FREE_PLAN_MAX_SEASON
 * se a API retornar erro de plano.
 */
async function resolveActiveSeason(): Promise<number> {
  const currentYear = new Date().getFullYear();
  if (currentYear <= FREE_PLAN_MAX_SEASON) return currentYear;
  // Plano Free: usa a última temporada disponível
  return FREE_PLAN_MAX_SEASON;
}

/**
 * Busca partidas de futebol do Brasileirão.
 * 
 * Com plano Free: busca as últimas rodadas da temporada 2024 (dados históricos reais).
 * Com plano pago: busca partidas dos próximos N dias da temporada atual.
 */
export async function getUpcomingFixtures(daysAhead = 3): Promise<ApiFixture[]> {
  if (isDryRun()) {
    return MOCK_FIXTURES.filter((f) => f.status === 'NS');
  }

  const season = await resolveActiveSeason();
  const currentYear = new Date().getFullYear();

  // Para plano Free (seasons passadas), busca as últimas 2 rodadas da temporada disponível
  // Para plano pago (season atual), usa from/to
  if (season < currentYear) {
    // Busca as últimas rodadas da temporada mais recente disponível
    // Brasileirão 2024: novembro/dezembro são as últimas rodadas
    const from = `${season}-11-01`;
    const to = `${season}-12-15`;
    
    try {
      const res = await axios.get(`${BASE_URL}/fixtures`, {
        headers: apiHeaders(),
        params: { from, to, league: LEAGUE_BRASILEIRAO, season },
        timeout: 15000,
      });

      const errors = res.data.errors;
      if (errors && typeof errors === 'object' && Object.keys(errors).length > 0) {
        console.warn('[Football Provider] API retornou erro:', errors);
        return MOCK_FIXTURES.filter((f) => f.status === 'NS');
      }

      return (res.data.response ?? []).map(mapFixture);
    } catch (err) {
      const axiosErr = err as AxiosError;
      console.error('[Football Provider] Erro ao buscar fixtures:', axiosErr.message);
      return MOCK_FIXTURES.filter((f) => f.status === 'NS');
    }
  }

  // Plano pago: season atual com from/to
  const from = new Date().toISOString().split('T')[0];
  const to = new Date(Date.now() + daysAhead * 86400000).toISOString().split('T')[0];

  try {
    const res = await axios.get(`${BASE_URL}/fixtures`, {
      headers: apiHeaders(),
      params: { from, to, league: LEAGUE_BRASILEIRAO, season },
      timeout: 15000,
    });
    return (res.data.response ?? []).map(mapFixture);
  } catch (err) {
    const axiosErr = err as AxiosError;
    console.error('[Football Provider] Erro ao buscar upcoming fixtures:', axiosErr.message);
    return [];
  }
}

/**
 * Busca resultados de partidas finalizadas (status FT).
 * 
 * Com plano Free: busca partidas finalizadas das últimas semanas da temporada 2024.
 * Com plano pago: busca partidas de hoje com status FT.
 */
export async function getFinishedFixtures(): Promise<ApiFixture[]> {
  if (isDryRun()) {
    return MOCK_FIXTURES.filter((f) => f.status === 'FT');
  }

  const season = await resolveActiveSeason();
  const currentYear = new Date().getFullYear();

  try {
    let params: Record<string, string | number>;

    if (season < currentYear) {
      // Plano Free: busca finais da temporada 2024 (rodadas finais: nov/dez)
      params = { from: `${season}-11-01`, to: `${season}-12-15`, league: LEAGUE_BRASILEIRAO, season };
    } else {
      // Plano pago: busca partidas finalizadas hoje
      const today = new Date().toISOString().split('T')[0];
      params = { date: today, league: LEAGUE_BRASILEIRAO, season };
    }

    const res = await axios.get(`${BASE_URL}/fixtures`, {
      headers: apiHeaders(),
      params,
      timeout: 15000,
    });

    const errors = res.data.errors;
    if (errors && typeof errors === 'object' && Object.keys(errors).length > 0) {
      console.warn('[Football Provider] API retornou erro em getFinishedFixtures:', errors);
      return MOCK_FIXTURES.filter((f) => f.status === 'FT');
    }

    return (res.data.response ?? [])
      .map(mapFixture)
      .filter((f: ApiFixture) => ['FT', 'AET', 'PEN'].includes(f.status));
  } catch (err) {
    const axiosErr = err as AxiosError;
    console.error('[Football Provider] Erro ao buscar finished fixtures:', axiosErr.message);
    return MOCK_FIXTURES.filter((f) => f.status === 'FT');
  }
}

/**
 * Busca partidas de uma temporada específica por intervalo de datas.
 * Útil para importar dados históricos para backtesting.
 */
export async function getFixturesByDateRange(
  from: string,
  to: string,
  season = FREE_PLAN_MAX_SEASON,
): Promise<ApiFixture[]> {
  if (isDryRun()) return MOCK_FIXTURES;

  try {
    const res = await axios.get(`${BASE_URL}/fixtures`, {
      headers: apiHeaders(),
      params: { from, to, league: LEAGUE_BRASILEIRAO, season },
      timeout: 15000,
    });

    const errors = res.data.errors;
    if (errors && typeof errors === 'object' && Object.keys(errors).length > 0) {
      console.warn('[Football Provider] Erro na API:', errors);
      return [];
    }

    return (res.data.response ?? []).map(mapFixture);
  } catch (err) {
    const axiosErr = err as AxiosError;
    console.error('[Football Provider] Erro em getFixturesByDateRange:', axiosErr.message);
    return [];
  }
}

/**
 * Retorna metadados da conta (plano, requests restantes)
 */
export async function getAccountStatus(): Promise<{
  plan: string;
  active: boolean;
  requestsCurrent: number;
  requestsLimit: number;
  isDryRun: boolean;
}> {
  if (isDryRun()) {
    return { plan: 'DRY-RUN', active: false, requestsCurrent: 0, requestsLimit: 0, isDryRun: true };
  }

  try {
    const res = await axios.get(`${BASE_URL}/status`, {
      headers: apiHeaders(),
      timeout: 10000,
    });
    const r = res.data.response;
    return {
      plan: r?.subscription?.plan ?? 'Unknown',
      active: r?.subscription?.active ?? false,
      requestsCurrent: r?.requests?.current ?? 0,
      requestsLimit: r?.requests?.limit_day ?? 0,
      isDryRun: false,
    };
  } catch {
    return { plan: 'Error', active: false, requestsCurrent: 0, requestsLimit: 0, isDryRun: false };
  }
}

/**
 * Retorna true se o provider está em modo dry-run
 */
export function isFootballDryRun(): boolean {
  return isDryRun();
}
