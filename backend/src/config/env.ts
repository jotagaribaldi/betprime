/**
 * Carrega as variáveis de ambiente do arquivo .env.
 * Este módulo deve ser importado ANTES de qualquer outro módulo que use process.env.
 * 
 * Com ESM (type: module), o import estático executa antes do código do módulo atual,
 * mas dotenv.config() popula process.env sincronamente, então qualquer módulo que
 * chame config() após o import deste arquivo terá as variáveis disponíveis.
 */
import { config as dotenvConfig } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
// Carrega o .env da raiz do backend (dois níveis acima de src/config/)
dotenvConfig({ path: resolve(__dirname, '../../.env') });

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  jwtSecret: process.env.JWT_SECRET || 'betprime_dev_secret_key',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigins: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:5173'],
  // ── Fase 6: APIs Externas ─────────────────────────────────────────────────
  apiFootballKey: process.env.APIFOOTBALL_KEY || '',
  oddsApiKey: process.env.ODDS_API_KEY || '',
  syncEnabled: process.env.SYNC_ENABLED !== 'false',
  syncOddsInterval: parseInt(process.env.SYNC_ODDS_INTERVAL || '15', 10),
  syncFixturesIntervalHours: parseInt(process.env.SYNC_FIXTURES_INTERVAL_HOURS || '6', 10),
};
