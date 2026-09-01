import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import type { BacktestSummary } from '@betprime/statistics';
import './BacktestingView.css';

// ── Types ─────────────────────────────────────────────────────────────────────

interface SettledAnalysis {
  id: string;
  isSettled: boolean;
  homeScoreFinal: number | null;
  awayScoreFinal: number | null;
  homeWinProb: number;
  profitPnl: number | null;
  brierScore: number | null;
  clvPercent: number | null;
  settledAt: string | null;
  createdAt: string;
  match: {
    homeTeam: { name: string };
    awayTeam: { name: string };
  };
}

interface UnsettledAnalysis {
  id: string;
  isSettled: boolean;
  homeWinProb: number;
  createdAt: string;
  match: {
    homeTeam: { name: string };
    awayTeam: { name: string };
  };
}

// ── Settle Modal ──────────────────────────────────────────────────────────────

interface SettleModalProps {
  analysis: UnsettledAnalysis | SettledAnalysis;
  onClose: () => void;
  onSettled: () => void;
}

function SettleModal({ analysis, onClose, onSettled }: SettleModalProps) {
  const [homeGoals, setHomeGoals] = useState('');
  const [awayGoals, setAwayGoals] = useState('');
  const [placedOdd, setPlacedOdd] = useState('2.00');
  const [closingOddHome, setClosingOddHome] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (homeGoals === '' || awayGoals === '') {
      setError('Informe o placar final.');
      return;
    }

    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        homeScoreFinal: Number(homeGoals),
        awayScoreFinal: Number(awayGoals),
        placedOdd: Number(placedOdd) || 2.0,
      };
      if (closingOddHome) {
        payload.closingOdds = { home: Number(closingOddHome) };
      }

      await api.post(`/analyses/${analysis.id}/settle`, payload);
      onSettled();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setError(e?.response?.data?.error ?? 'Erro ao liquidar análise.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="settle-modal-overlay" onClick={onClose}>
      <div className="settle-modal" onClick={(e) => e.stopPropagation()}>
        <div className="settle-modal-header">
          <h3>🏁 Registrar Resultado</h3>
          <button className="settle-modal-close" onClick={onClose} type="button">✕</button>
        </div>

        <div className="settle-match-label">
          <strong>{analysis.match.homeTeam.name}</strong>
          {' × '}
          <strong>{analysis.match.awayTeam.name}</strong>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div className="settle-score-row">
            <div className="settle-score-input">
              <label>{analysis.match.homeTeam.name}</label>
              <input
                id="home-goals"
                type="number"
                min="0"
                max="30"
                value={homeGoals}
                onChange={(e) => setHomeGoals(e.target.value)}
                placeholder="0"
                autoFocus
              />
            </div>
            <div className="vs-sep">×</div>
            <div className="settle-score-input">
              <label>{analysis.match.awayTeam.name}</label>
              <input
                id="away-goals"
                type="number"
                min="0"
                max="30"
                value={awayGoals}
                onChange={(e) => setAwayGoals(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <div className="settle-odds-row">
            <div className="settle-form-group">
              <label>Odd Apostada (Mandante)</label>
              <input
                id="placed-odd"
                type="number"
                step="0.01"
                min="1.01"
                value={placedOdd}
                onChange={(e) => setPlacedOdd(e.target.value)}
                placeholder="ex: 2.40"
              />
            </div>
            <div className="settle-form-group">
              <label>Odd de Fechamento (opcional)</label>
              <input
                id="closing-odd"
                type="number"
                step="0.01"
                min="1.01"
                value={closingOddHome}
                onChange={(e) => setClosingOddHome(e.target.value)}
                placeholder="ex: 2.20"
              />
            </div>
          </div>

          {error && (
            <p style={{ color: 'var(--color-red)', fontSize: 'var(--text-sm)', margin: 0 }}>{error}</p>
          )}

          <button className="settle-submit-btn" type="submit" disabled={loading}>
            {loading ? 'Registrando...' : '✅ Confirmar Resultado'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ── Equity Curve SVG ──────────────────────────────────────────────────────────

function EquityCurve({ curve }: { curve: BacktestSummary['equityCurve'] }) {
  if (!curve || curve.length < 2) {
    return <div style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: 'var(--space-6)' }}>Curva indisponível</div>;
  }

  const profits = curve.map((p) => p.cumulativeProfit);
  const minP = Math.min(...profits, 0);
  const maxP = Math.max(...profits, 0);
  const range = maxP - minP || 1;
  const W = 100;
  const H = 100;
  const pad = 5;

  const toX = (i: number) => pad + ((i / (curve.length - 1)) * (W - 2 * pad));
  const toY = (v: number) => H - pad - (((v - minP) / range) * (H - 2 * pad));

  const points = curve.map((p, i) => `${toX(i).toFixed(2)},${toY(p.cumulativeProfit).toFixed(2)}`).join(' ');
  const zeroY = toY(0).toFixed(2);
  const isPositive = curve[curve.length - 1].cumulativeProfit >= 0;

  return (
    <div className="equity-chart-area">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        <line x1="0" y1={zeroY} x2={W} y2={zeroY} className="equity-zero-line" />
        <polyline
          points={points}
          fill="none"
          stroke={isPositive ? 'var(--color-green)' : 'var(--color-red)'}
          strokeWidth="1.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function BacktestingView() {
  const [metrics, setMetrics] = useState<BacktestSummary | null>(null);
  const [history, setHistory] = useState<SettledAnalysis[]>([]);
  const [unsettled, setUnsettled] = useState<UnsettledAnalysis[]>([]);
  const [settleTarget, setSettleTarget] = useState<UnsettledAnalysis | SettledAnalysis | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(true);

  const loadData = useCallback(async () => {
    setLoadingMetrics(true);
    try {
      const [metricsRes, historyRes, allRes] = await Promise.all([
        api.get<BacktestSummary>('/backtest/metrics'),
        api.get<SettledAnalysis[]>('/backtest/history'),
        api.get<UnsettledAnalysis[]>('/analyses'),
      ]);
      setMetrics(metricsRes.data);
      setHistory(historyRes.data);
      setUnsettled(allRes.data.filter((a) => !a.isSettled).slice(0, 20));
    } catch {
      // ignore errors silently
    } finally {
      setLoadingMetrics(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSettled = () => {
    setSettleTarget(null);
    loadData();
  };

  const fmt = (n: number, decimals = 2) =>
    Number.isFinite(n) ? n.toFixed(decimals) : '—';
  const fmtPct = (n: number) => (Number.isFinite(n) ? `${n >= 0 ? '+' : ''}${n.toFixed(2)}%` : '—');
  const fmtDate = (s: string | null) => (s ? new Date(s).toLocaleDateString('pt-BR') : '—');

  const kpiClass = (v: number) => (v > 0 ? 'positive' : v < 0 ? 'negative' : 'neutral');

  return (
    <div className="backtest-view">
      {/* ── Header ─────────────────────────────── */}
      <div className="backtest-header">
        <div className="backtest-header-title">
          <h2>🔬 Auditoria & Backtesting</h2>
          <p>Acompanhe a performance histórica do seu modelo estatístico</p>
        </div>
      </div>

      {/* ── KPI Cards ──────────────────────────── */}
      {loadingMetrics ? (
        <div style={{ color: 'var(--color-text-muted)', textAlign: 'center', padding: 'var(--space-8)' }}>
          Carregando métricas...
        </div>
      ) : metrics && metrics.totalBets > 0 ? (
        <>
          <div className="backtest-kpi-grid">
            <div className="kpi-card">
              <span className="kpi-icon">📈</span>
              <span className="kpi-label">ROI</span>
              <span className={`kpi-value ${kpiClass(metrics.roi)}`}>{fmtPct(metrics.roi)}</span>
              <span className="kpi-sub">{metrics.totalBets} apostas</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon">🎯</span>
              <span className="kpi-label">Hit Rate</span>
              <span className={`kpi-value ${kpiClass(metrics.hitRate - 50)}`}>{fmt(metrics.hitRate)}%</span>
              <span className="kpi-sub">{metrics.wins}V / {metrics.losses}D</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon">💰</span>
              <span className="kpi-label">PnL Total</span>
              <span className={`kpi-value ${kpiClass(metrics.totalProfit)}`}>{fmtPct(metrics.totalProfit)}</span>
              <span className="kpi-sub">R$ {fmt(metrics.totalStaked)} investido</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon">📉</span>
              <span className="kpi-label">Max Drawdown</span>
              <span className="kpi-value negative">-{fmt(metrics.maxDrawdown)}%</span>
              <span className="kpi-sub">pior queda consecutiva</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon">⚡</span>
              <span className="kpi-label">CLV Médio</span>
              <span className={`kpi-value ${kpiClass(metrics.avgClvPercent)}`}>{fmtPct(metrics.avgClvPercent)}</span>
              <span className="kpi-sub">{fmt(metrics.beatClosingRate)}% beat line</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon">🎲</span>
              <span className="kpi-label">Brier Score</span>
              <span className={`kpi-value ${metrics.overallBrierScore < 0.2 ? 'positive' : metrics.overallBrierScore < 0.3 ? 'accent' : 'negative'}`}>
                {fmt(metrics.overallBrierScore, 4)}
              </span>
              <span className="kpi-sub">0 = perfeito · 0.25 = aleatório</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-icon">📊</span>
              <span className="kpi-label">Log Loss</span>
              <span className={`kpi-value ${metrics.overallLogLoss < 0.5 ? 'positive' : metrics.overallLogLoss < 0.7 ? 'accent' : 'negative'}`}>
                {fmt(metrics.overallLogLoss, 4)}
              </span>
              <span className="kpi-sub">quanto menor, melhor</span>
            </div>
          </div>

          {/* ── Equity Curve ─────────────────────── */}
          <div className="equity-curve-card">
            <div className="card-header">
              <h3 className="card-title">📈 Curva de Evolução da Banca</h3>
              <span className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>
                PnL acumulado ao longo das apostas resolvidas
              </span>
            </div>
            <EquityCurve curve={metrics.equityCurve} />
          </div>
        </>
      ) : (
        <div className="card">
          <div className="backtest-empty">
            <span className="backtest-empty-icon">📭</span>
            <h3>Nenhuma análise liquidada ainda</h3>
            <p>
              Liquide suas análises salvas registrando o placar final para começar a acompanhar
              as métricas de backtesting do seu modelo.
            </p>
          </div>
        </div>
      )}

      {/* ── Análises pendentes de liquidação ───── */}
      {unsettled.length > 0 && (
        <div className="history-card">
          <div className="card-header">
            <h3 className="card-title">⏳ Aguardando Resultado ({unsettled.length})</h3>
          </div>
          <div className="history-table-wrapper">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Partida</th>
                  <th>Prob. Mandante</th>
                  <th>Criado em</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {unsettled.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong>{a.match.homeTeam.name}</strong>
                      <span style={{ color: 'var(--color-text-muted)' }}> × </span>
                      <strong>{a.match.awayTeam.name}</strong>
                    </td>
                    <td className="text-mono">{(a.homeWinProb * 100).toFixed(1)}%</td>
                    <td className="text-muted">{fmtDate(a.createdAt)}</td>
                    <td>
                      <button
                        className="settle-btn"
                        onClick={() => setSettleTarget(a)}
                      >
                        Registrar Resultado
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Histórico de liquidações ──────────── */}
      <div className="history-card">
        <div className="card-header">
          <h3 className="card-title">📋 Histórico Auditado</h3>
          <span className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>
            {history.length} partidas liquidadas
          </span>
        </div>
        {history.length === 0 ? (
          <div className="backtest-empty" style={{ padding: 'var(--space-6)' }}>
            <p>Nenhuma análise liquidada ainda.</p>
          </div>
        ) : (
          <div className="history-table-wrapper">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Partida</th>
                  <th>Placar</th>
                  <th>Resultado</th>
                  <th>PnL</th>
                  <th>CLV</th>
                  <th>Brier</th>
                  <th>Data</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {history.map((a) => {
                  const isWin = a.profitPnl !== null && a.profitPnl > 0;
                  return (
                    <tr key={a.id}>
                      <td>
                        <strong>{a.match.homeTeam.name}</strong>
                        <span style={{ color: 'var(--color-text-muted)' }}> × </span>
                        <strong>{a.match.awayTeam.name}</strong>
                      </td>
                      <td className="text-mono">
                        {a.homeScoreFinal ?? '?'} – {a.awayScoreFinal ?? '?'}
                      </td>
                      <td>
                        <span className={`result-badge ${isWin ? 'win' : 'loss'}`}>
                          {isWin ? '✓ Win' : '✗ Loss'}
                        </span>
                      </td>
                      <td className={`text-mono ${isWin ? 'text-green' : 'text-red'}`}>
                        {a.profitPnl !== null ? fmtPct(a.profitPnl) : '—'}
                      </td>
                      <td className={`text-mono ${(a.clvPercent ?? 0) >= 0 ? 'text-green' : 'text-red'}`}>
                        {a.clvPercent !== null ? fmtPct(a.clvPercent) : '—'}
                      </td>
                      <td className="text-mono text-muted">
                        {a.brierScore !== null ? fmt(a.brierScore, 4) : '—'}
                      </td>
                      <td className="text-muted">{fmtDate(a.settledAt)}</td>
                      <td>
                        <button className="settle-btn" onClick={() => setSettleTarget(a)}>
                          Corrigir
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Modal de Liquidação ─────────────────── */}
      {settleTarget && (
        <SettleModal
          analysis={settleTarget}
          onClose={() => setSettleTarget(null)}
          onSettled={handleSettled}
        />
      )}
    </div>
  );
}
