/**
 * Provider para The Odds API (https://the-odds-api.com/)
 * Suporta dry-run quando ODDS_API_KEY não está configurada.
 *
 * NOTA: A endpoint de odds retorna nomes reais dos times (ex: "Flamengo")
 * e não strings "home"/"away". A normalização é feita comparando com os
 * nomes dos times do evento.
 * 
 * BTTS não é suportado para soccer_brazil_campeonato — mercados disponíveis:
 * h2h (1X2) e totals (Over/Under).
 */
import axios from 'axios';
import { config } from '../config/env.js';

const BASE_URL = 'https://api.the-odds-api.com/v4';

// Sport key principal; fallback para ligues europeias se fora de temporada
const SOCCER_SPORT_KEYS = [
  'soccer_brazil_campeonato',
  'soccer_brazil_serie_b',
  'soccer_conmebol_copa_libertadores',
];

export interface ApiOdd {
  bookmaker: string;
  market: string;    // '1X2', 'OVER_UNDER_2.5', 'BTTS'
  selection: string; // 'home', 'draw', 'away', 'over_2.5', 'under_2.5'
  value: number;
}

export interface ApiEventOdds {
  externalId: string;
  homeTeam: string;
  awayTeam: string;
  commenceTime: string;
  sportKey: string;
  odds: ApiOdd[];
}

// ── Dados mockados para dry-run ────────────────────────────────────────────────
const MOCK_ODDS: ApiEventOdds[] = [
  {
    externalId: 'mock-gremio-inter',
    homeTeam: 'Grêmio',
    awayTeam: 'Internacional',
    commenceTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    sportKey: 'mock',
    odds: [
      { bookmaker: 'Betano', market: '1X2', selection: 'home', value: 2.30 },
      { bookmaker: 'Betano', market: '1X2', selection: 'draw', value: 3.10 },
      { bookmaker: 'Betano', market: '1X2', selection: 'away', value: 3.40 },
      { bookmaker: 'Bet365', market: '1X2', selection: 'home', value: 2.35 },
      { bookmaker: 'Bet365', market: '1X2', selection: 'draw', value: 3.20 },
      { bookmaker: 'Bet365', market: '1X2', selection: 'away', value: 3.30 },
      { bookmaker: 'Betano', market: 'OVER_UNDER_2.5', selection: 'over_2.5', value: 2.10 },
      { bookmaker: 'Betano', market: 'OVER_UNDER_2.5', selection: 'under_2.5', value: 1.75 },
      { bookmaker: 'Betano', market: 'BTTS', selection: 'yes', value: 1.95 },
      { bookmaker: 'Betano', market: 'BTTS', selection: 'no', value: 1.85 },
    ],
  },
  {
    externalId: 'mock-flamengo-palmeiras',
    homeTeam: 'Flamengo',
    awayTeam: 'Palmeiras',
    commenceTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    sportKey: 'mock',
    odds: [
      { bookmaker: 'Superbet', market: '1X2', selection: 'home', value: 2.00 },
      { bookmaker: 'Superbet', market: '1X2', selection: 'draw', value: 3.40 },
      { bookmaker: 'Superbet', market: '1X2', selection: 'away', value: 3.80 },
      { bookmaker: 'Superbet', market: 'OVER_UNDER_2.5', selection: 'over_2.5', value: 2.25 },
      { bookmaker: 'Superbet', market: 'OVER_UNDER_2.5', selection: 'under_2.5', value: 1.65 },
    ],
  },
];

function isDryRun(): boolean {
  return !config.oddsApiKey;
}

/**
 * Tenta buscar odds de vários sport keys em sequência.
 * Retorna os dados do primeiro que tiver jogos disponíveis.
 */
export async function getSoccerOdds(
  regions: string[] = ['eu', 'uk'],
): Promise<ApiEventOdds[]> {
  if (isDryRun()) {
    return MOCK_ODDS;
  }

  // Mercados suportados para futebol brasileiro (btts NÃO é suportado neste endpoint)
  const markets = ['h2h', 'totals'].join(',');

  for (const sportKey of SOCCER_SPORT_KEYS) {
    try {
      const res = await axios.get(`${BASE_URL}/sports/${sportKey}/odds`, {
        params: {
          apiKey: config.oddsApiKey,
          regions: regions.join(','),
          markets,
          oddsFormat: 'decimal',
        },
        timeout: 15000,
      });

      const events: ApiEventOdds[] = (res.data ?? []).map((event: any) => {
        const odds: ApiOdd[] = [];

        for (const bk of event.bookmakers ?? []) {
          for (const mkt of bk.markets ?? []) {
            const marketKey = normalizeMarket(mkt.key);
            for (const outcome of mkt.outcomes ?? []) {
              const selection = normalizeSelection(
                mkt.key,
                outcome.name,
                outcome.point,
                event.home_team,
                event.away_team,
              );
              odds.push({
                bookmaker: bk.title,
                market: marketKey,
                selection,
                value: outcome.price,
              });
            }
          }
        }

        return {
          externalId: event.id,
          homeTeam: event.home_team,
          awayTeam: event.away_team,
          commenceTime: event.commence_time,
          sportKey,
          odds,
        } as ApiEventOdds;
      });

      if (events.length > 0) {
        console.log(`[OddsAPI] ✅ ${events.length} eventos encontrados em ${sportKey}`);
        return events;
      }

      console.log(`[OddsAPI] ⚠️ ${sportKey}: sem eventos ativos — tentando próximo...`);
    } catch (err: any) {
      const status = err?.response?.status;
      const msg = err?.response?.data?.message ?? err?.message ?? 'Erro desconhecido';
      console.warn(`[OddsAPI] ⚠️ ${sportKey} retornou ${status ?? 'erro'}: ${msg}`);
      // 422 = esporte fora de temporada ou mercado inválido — tenta o próximo
      if (status !== 422 && status !== 404) throw err;
    }
  }

  console.warn('[OddsAPI] ⚠️ Nenhum esporte ativo encontrado — usando dados mockados.');
  return MOCK_ODDS;
}

// ── Normalização ───────────────────────────────────────────────────────────────

function normalizeMarket(key: string): string {
  if (key === 'h2h') return '1X2';
  if (key.startsWith('totals')) {
    const line = key.replace('totals', '').trim() || '2.5';
    return `OVER_UNDER_${line || '2.5'}`;
  }
  if (key === 'btts') return 'BTTS';
  return key.toUpperCase();
}

/**
 * Normaliza o selection da API para o formato interno.
 * 
 * Para h2h: a API retorna o nome do time ou "Draw" — comparamos com home/away do evento.
 * Para totals: a API retorna "Over"/"Under" com um `point` (linha).
 * Para btts: a API retorna "Yes"/"No".
 */
function normalizeSelection(
  marketKey: string,
  name: string,
  point: number | undefined,
  homeTeam: string,
  awayTeam: string,
): string {
  if (marketKey === 'h2h') {
    if (name.toLowerCase() === 'draw') return 'draw';
    // Compara o nome retornado com os times do evento
    if (name.toLowerCase() === homeTeam.toLowerCase()) return 'home';
    if (name.toLowerCase() === awayTeam.toLowerCase()) return 'away';
    // Fallback: verifica se o nome contém partes do time
    if (homeTeam.toLowerCase().includes(name.toLowerCase()) || name.toLowerCase().includes(homeTeam.toLowerCase())) return 'home';
    if (awayTeam.toLowerCase().includes(name.toLowerCase()) || name.toLowerCase().includes(awayTeam.toLowerCase())) return 'away';
    // Último recurso: mantém o nome original (não deve acontecer)
    return name.toLowerCase();
  }

  if (marketKey.startsWith('totals')) {
    const line = point ?? 2.5;
    return name.toLowerCase() === 'over' ? `over_${line}` : `under_${line}`;
  }

  if (marketKey === 'btts') {
    return name.toLowerCase() === 'yes' ? 'yes' : 'no';
  }

  return name.toLowerCase();
}

export function isOddsDryRun(): boolean {
  return isDryRun();
}
