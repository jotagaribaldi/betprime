import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import './UpcomingMatchesView.css';

interface OddEntry {
  bookmaker: string;
  selection: string;
  value: number;
}

interface UpcomingMatch {
  id: string;
  date: string;
  competition: string | null;
  stadium: string | null;
  status: string;
  oddsLastSyncedAt: string | null;
  homeTeam: { id: string; name: string; shortName: string | null };
  awayTeam: { id: string; name: string; shortName: string | null };
  analysesCount: number;
  bookmakerCount: number;
  bestOdds: { home: number; draw: number; away: number };
  markets: Record<string, OddEntry[]>;
}

function formatDate(iso: string): { date: string; time: string; relative: string } {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = d.getTime() - now.getTime();
  const diffH = diffMs / (1000 * 60 * 60);
  const diffD = diffMs / (1000 * 60 * 60 * 24);

  let relative = '';
  if (diffH < 1 && diffH > 0) relative = `Em ${Math.round(diffH * 60)}min`;
  else if (diffH < 24 && diffH > 0) relative = `Hoje`;
  else if (diffD < 2 && diffD > 0) relative = `Amanhã`;
  else relative = `Em ${Math.floor(diffD)} dias`;

  return {
    date: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', weekday: 'short' }),
    time: d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    relative,
  };
}

function getBestOuOdds(markets: Record<string, OddEntry[]>, line: string) {
  const key = `OVER_UNDER_${line}`;
  const m = markets[key] ?? [];
  const over = Math.max(0, ...m.filter((o) => o.selection === `over_${line}`).map((o) => o.value));
  const under = Math.max(0, ...m.filter((o) => o.selection === `under_${line}`).map((o) => o.value));
  return { over, under };
}

export default function UpcomingMatchesView() {
  const navigate = useNavigate();
  const [matches, setMatches] = useState<UpcomingMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [daysFilter, setDaysFilter] = useState(7);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'books'>('date');

  const fetchMatches = useCallback(async () => {
    try {
      const res = await api.get(`/matches/upcoming?days=${daysFilter}`);
      setMatches(res.data);
      setLastSync(new Date());
    } catch (err) {
      console.error('Erro ao carregar partidas:', err);
    } finally {
      setLoading(false);
    }
  }, [daysFilter]);

  useEffect(() => {
    setLoading(true);
    fetchMatches();
  }, [fetchMatches]);

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      await api.post('/sync/odds');
      await fetchMatches();
    } catch (err) {
      console.error('Erro ao sincronizar:', err);
    } finally {
      setSyncing(false);
    }
  };

  const handleAnalyze = (match: UpcomingMatch) => {
    navigate('/analysis/new', {
      state: {
        prefill: {
          homeTeam: match.homeTeam.name,
          awayTeam: match.awayTeam.name,
          matchDate: match.date.split('T')[0],
          competition: match.competition ?? 'Brasileirão Série A',
          stadium: match.stadium ?? '',
        },
      },
    });
  };

  const filtered = matches
    .filter((m) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        m.homeTeam.name.toLowerCase().includes(q) ||
        m.awayTeam.name.toLowerCase().includes(q) ||
        (m.competition ?? '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'books') return b.bookmakerCount - a.bookmakerCount;
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });

  // Group by date
  const grouped: Record<string, UpcomingMatch[]> = {};
  for (const m of filtered) {
    const dateKey = new Date(m.date).toLocaleDateString('pt-BR', {
      weekday: 'long', day: '2-digit', month: 'long',
    });
    if (!grouped[dateKey]) grouped[dateKey] = [];
    grouped[dateKey].push(m);
  }

  return (
    <div className="upcoming-view">
      {/* Header */}
      <div className="upcoming-header">
        <div className="upcoming-title-block">
          <h1 className="upcoming-title">🗓️ Jogos Próximos</h1>
          <p className="upcoming-subtitle">
            Partidas sincronizadas com odds em tempo real — Brasileirão Série A
          </p>
        </div>
        <div className="upcoming-header-actions">
          <button
            className={`btn btn-sync ${syncing ? 'syncing' : ''}`}
            onClick={handleSyncNow}
            disabled={syncing}
            id="btn-sync-odds"
          >
            {syncing ? (
              <><span className="spin-icon">⟳</span> Sincronizando...</>
            ) : (
              <><span>🔄</span> Sincronizar Odds</>
            )}
          </button>
          {lastSync && (
            <span className="last-sync-label">
              Atualizado: {lastSync.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      </div>

      {/* Stats Bar */}
      <div className="upcoming-stats-bar">
        <div className="stat-pill">
          <span className="stat-pill-icon">⚽</span>
          <span className="stat-pill-value">{matches.length}</span>
          <span className="stat-pill-label">Partidas</span>
        </div>
        <div className="stat-pill">
          <span className="stat-pill-icon">📊</span>
          <span className="stat-pill-value">{Math.max(0, ...matches.map((m) => m.bookmakerCount))}</span>
          <span className="stat-pill-label">Casas (max)</span>
        </div>
        <div className="stat-pill">
          <span className="stat-pill-icon">🔬</span>
          <span className="stat-pill-value">{matches.filter((m) => m.analysesCount > 0).length}</span>
          <span className="stat-pill-label">Com análise</span>
        </div>
        <div className="stat-pill">
          <span className="stat-pill-icon">📅</span>
          <span className="stat-pill-value">{Object.keys(grouped).length}</span>
          <span className="stat-pill-label">Datas</span>
        </div>
      </div>

      {/* Filters */}
      <div className="upcoming-filters">
        <div className="filter-group">
          <input
            type="text"
            className="input filter-search"
            placeholder="🔍 Buscar time ou competição..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            id="search-upcoming"
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Janela:</label>
          {([3, 7, 14] as const).map((d) => (
            <button
              key={d}
              className={`filter-btn ${daysFilter === d ? 'active' : ''}`}
              onClick={() => setDaysFilter(d)}
            >
              {d === 3 ? '3 dias' : d === 7 ? '7 dias' : '14 dias'}
            </button>
          ))}
        </div>
        <div className="filter-group">
          <label className="filter-label">Ordenar:</label>
          <button
            className={`filter-btn ${sortBy === 'date' ? 'active' : ''}`}
            onClick={() => setSortBy('date')}
          >
            📅 Data
          </button>
          <button
            className={`filter-btn ${sortBy === 'books' ? 'active' : ''}`}
            onClick={() => setSortBy('books')}
          >
            📊 Casas
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="upcoming-loading">
          <div className="spin-large" />
          <p>Carregando partidas sincronizadas...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="upcoming-empty">
          <div className="empty-icon">📭</div>
          <h3>Nenhuma partida encontrada</h3>
          <p>
            {matches.length === 0
              ? 'Clique em "Sincronizar Odds" para buscar os próximos jogos do Brasileirão.'
              : 'Tente ajustar os filtros de busca.'}
          </p>
          {matches.length === 0 && (
            <button className="btn btn-primary" onClick={handleSyncNow} disabled={syncing}>
              {syncing ? 'Sincronizando...' : '🔄 Sincronizar agora'}
            </button>
          )}
        </div>
      ) : (
        <div className="upcoming-groups">
          {Object.entries(grouped).map(([dateLabel, dayMatches]) => (
            <div key={dateLabel} className="day-group">
              <div className="day-group-header">
                <span className="day-group-label">{dateLabel}</span>
                <span className="day-group-count">{dayMatches.length} jogo{dayMatches.length !== 1 ? 's' : ''}</span>
              </div>
              <div className="match-cards-list">
                {dayMatches.map((match) => (
                  <MatchCard
                    key={match.id}
                    match={match}
                    isExpanded={expandedId === match.id}
                    onToggleExpand={() => setExpandedId(expandedId === match.id ? null : match.id)}
                    onAnalyze={() => handleAnalyze(match)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── MatchCard ──────────────────────────────────────────────────────────────────

interface MatchCardProps {
  match: UpcomingMatch;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onAnalyze: () => void;
}

function MatchCard({ match, isExpanded, onToggleExpand, onAnalyze }: MatchCardProps) {
  const { time, relative } = formatDate(match.date);
  const { home, draw, away } = match.bestOdds;
  const ou25 = getBestOuOdds(match.markets, '2.5');
  const ou15 = getBestOuOdds(match.markets, '1.5');
  const ou35 = getBestOuOdds(match.markets, '3.5');

  const hasOdds = home > 0 || draw > 0 || away > 0;
  const isLive = match.status === 'LIVE';

  return (
    <div className={`match-card ${isExpanded ? 'expanded' : ''} ${isLive ? 'live' : ''}`}>
      {/* Main Row */}
      <div className="match-card-main" onClick={onToggleExpand}>
        {/* Time */}
        <div className="mc-time">
          {isLive ? (
            <span className="live-badge">🔴 AO VIVO</span>
          ) : (
            <>
              <span className="mc-hour">{time}</span>
              <span className="mc-relative">{relative}</span>
            </>
          )}
        </div>

        {/* Teams */}
        <div className="mc-teams">
          <div className="mc-team home">
            <span className="mc-team-name">{match.homeTeam.name}</span>
          </div>
          <div className="mc-vs">VS</div>
          <div className="mc-team away">
            <span className="mc-team-name">{match.awayTeam.name}</span>
          </div>
        </div>

        {/* Best 1X2 Odds */}
        <div className="mc-odds-1x2">
          {hasOdds ? (
            <>
              <div className="mc-odd home-odd">
                <span className="mc-odd-label">1</span>
                <span className="mc-odd-value">{home > 0 ? home.toFixed(2) : '—'}</span>
              </div>
              <div className="mc-odd draw-odd">
                <span className="mc-odd-label">X</span>
                <span className="mc-odd-value">{draw > 0 ? draw.toFixed(2) : '—'}</span>
              </div>
              <div className="mc-odd away-odd">
                <span className="mc-odd-label">2</span>
                <span className="mc-odd-value">{away > 0 ? away.toFixed(2) : '—'}</span>
              </div>
            </>
          ) : (
            <span className="mc-no-odds">Sem odds</span>
          )}
        </div>

        {/* Meta */}
        <div className="mc-meta">
          {match.bookmakerCount > 0 && (
            <span className="mc-books-badge">{match.bookmakerCount} casas</span>
          )}
          {match.analysesCount > 0 && (
            <span className="mc-analyzed-badge">✅ Analisado</span>
          )}
          <span className="mc-expand-icon">{isExpanded ? '▲' : '▼'}</span>
        </div>
      </div>

      {/* Expanded: Over/Under + Actions */}
      {isExpanded && (
        <div className="match-card-expanded animate-fade-in">
          <div className="mc-competition">
            {match.competition && <span>🏆 {match.competition}</span>}
            {match.stadium && <span>🏟️ {match.stadium}</span>}
            {match.oddsLastSyncedAt && (
              <span className="mc-sync-time">
                🕐 Sync: {new Date(match.oddsLastSyncedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>

          {/* Over/Under grid */}
          <div className="mc-ou-grid">
            <div className="mc-ou-header">
              <span>Linha</span>
              <span>Over</span>
              <span>Under</span>
            </div>
            {[
              { line: '1.5', data: ou15 },
              { line: '2.5', data: ou25 },
              { line: '3.5', data: ou35 },
            ].map(({ line, data }) => (
              data.over > 0 || data.under > 0 ? (
                <div key={line} className="mc-ou-row">
                  <span className="mc-ou-line">{line} gols</span>
                  <span className={`mc-ou-val ${data.over > 2 ? 'good-odd' : ''}`}>
                    {data.over > 0 ? data.over.toFixed(2) : '—'}
                  </span>
                  <span className={`mc-ou-val ${data.under > 2 ? 'good-odd' : ''}`}>
                    {data.under > 0 ? data.under.toFixed(2) : '—'}
                  </span>
                </div>
              ) : null
            ))}
          </div>

          {/* Bookmakers list */}
          {match.bookmakerCount > 0 && (
            <div className="mc-bookmakers">
              <span className="mc-bk-label">Casas disponíveis:</span>
              <div className="mc-bk-tags">
                {[...new Set(
                  Object.values(match.markets).flat().map((o) => o.bookmaker)
                )].slice(0, 8).map((bk) => (
                  <span key={bk} className="mc-bk-tag">{bk}</span>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="mc-actions">
            <button className="btn btn-primary btn-sm" onClick={onAnalyze} id={`btn-analyze-${match.id}`}>
              ⚽ Iniciar Análise
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
