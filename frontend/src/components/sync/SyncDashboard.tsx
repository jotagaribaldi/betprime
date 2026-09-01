import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import './SyncDashboard.css';

// ── Types ──────────────────────────────────────────────────────────────────────

interface RecentLog {
  id: string;
  jobName: string;
  status: string;
  itemsOk: number;
  itemsError: number;
  message: string | null;
  startedAt: string;
  finishedAt: string | null;
}

interface JobStatus {
  jobName: string;
  lastRunAt: string | null;
  nextRunAt: string | null;
  lastStatus: 'SUCCESS' | 'PARTIAL' | 'ERROR' | 'NEVER';
  itemsProcessed: number;
  isDryRun: boolean;
  recentLogs: RecentLog[];
}

interface SyncStatusResponse {
  isDryRunFootball: boolean;
  isDryRunOdds: boolean;
  jobs: JobStatus[];
}

// ── Helpers ────────────────────────────────────────────────────────────────────

const JOB_META: Record<string, { label: string; icon: string; description: string }> = {
  fixtures: {
    label: 'Partidas',
    icon: '📅',
    description: 'Importa partidas dos próximos 3 dias da API-Football',
  },
  odds: {
    label: 'Odds',
    icon: '📈',
    description: 'Busca odds atualizadas de múltiplas casas via The Odds API',
  },
  results: {
    label: 'Resultados',
    icon: '🏁',
    description: 'Liquida análises automaticamente com resultados finais',
  },
};

function statusClass(status: string): string {
  if (status === 'SUCCESS') return 'status-success';
  if (status === 'PARTIAL') return 'status-partial';
  if (status === 'ERROR') return 'status-error';
  return 'status-never';
}

function statusLabel(status: string): string {
  if (status === 'SUCCESS') return '✅ Sucesso';
  if (status === 'PARTIAL') return '⚠️ Parcial';
  if (status === 'ERROR') return '❌ Erro';
  return '⏳ Nunca';
}

function formatTime(isoString: string | null): string {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatRelative(isoString: string | null): string {
  if (!isoString) return '—';
  const diff = Date.now() - new Date(isoString).getTime();
  const secs = Math.floor(diff / 1000);
  if (secs < 60) return `há ${secs}s`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `há ${mins}min`;
  const hours = Math.floor(mins / 60);
  return `há ${hours}h`;
}

// ── Component ──────────────────────────────────────────────────────────────────

export default function SyncDashboard() {
  const [syncStatus, setSyncStatus] = useState<SyncStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [triggeringJob, setTriggeringJob] = useState<string | null>(null);
  const [triggerResults, setTriggerResults] = useState<Record<string, { message: string; status: string } | null>>({});
  const [activeLogJob, setActiveLogJob] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      const { data } = await api.get<SyncStatusResponse>('/sync/status');
      setSyncStatus(data);
      setError(null);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } }; message?: string };
      setError(e.response?.data?.error || e.message || 'Erro ao carregar status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 30000); // auto-refresh a cada 30s
    return () => clearInterval(interval);
  }, [fetchStatus]);

  const triggerJob = async (jobEndpoint: string, jobName: string) => {
    setTriggeringJob(jobName);
    setTriggerResults((prev) => ({ ...prev, [jobName]: null }));
    try {
      const { data } = await api.post(`/sync/${jobEndpoint}`);
      setTriggerResults((prev) => ({
        ...prev,
        [jobName]: { message: data.message, status: data.status },
      }));
      await fetchStatus(); // atualiza status após trigger
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } }; message?: string };
      setTriggerResults((prev) => ({
        ...prev,
        [jobName]: { message: e.response?.data?.error || e.message || 'Erro desconhecido', status: 'ERROR' },
      }));
    } finally {
      setTriggeringJob(null);
    }
  };

  if (loading) {
    return (
      <div className="sync-loading">
        <div className="sync-spinner" />
        <p>Carregando painel de sincronização...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="sync-error-state">
        <span className="sync-error-icon">⚠️</span>
        <p>{error}</p>
        <button className="sync-retry-btn" onClick={fetchStatus}>Tentar novamente</button>
      </div>
    );
  }

  const jobs = syncStatus?.jobs ?? [];

  return (
    <div className="sync-dashboard">
      {/* Header */}
      <div className="sync-header">
        <div className="sync-title-group">
          <h1 className="sync-title">🔗 Sincronização de Dados</h1>
          <p className="sync-subtitle">
            Controle e monitoramento das integrações com APIs externas de futebol
          </p>
        </div>
        <button className="sync-refresh-btn" onClick={fetchStatus} title="Atualizar agora">
          🔄 Atualizar
        </button>
      </div>

      {/* Mode Banner */}
      <div className={`sync-mode-banner ${syncStatus?.isDryRunFootball && syncStatus?.isDryRunOdds ? 'dry-run' : 'connected'}`}>
        <div className="sync-mode-indicator">
          <span className="sync-mode-dot" />
          {syncStatus?.isDryRunFootball && syncStatus?.isDryRunOdds ? (
            <>
              <strong>🟡 Modo Dry-Run</strong>
              <span>Nenhuma chave de API configurada. Usando dados mockados. Configure <code>APIFOOTBALL_KEY</code> e <code>ODDS_API_KEY</code> no <code>.env</code> do backend para ativar dados reais.</span>
            </>
          ) : (
            <>
              <strong>🟢 Modo Conectado</strong>
              <span>
                APIs ativas:
                {!syncStatus?.isDryRunFootball && <span className="api-badge api-active">API-Football ✓</span>}
                {!syncStatus?.isDryRunOdds && <span className="api-badge api-active">The Odds API ✓</span>}
                {syncStatus?.isDryRunFootball && <span className="api-badge api-dry">API-Football [dry]</span>}
                {syncStatus?.isDryRunOdds && <span className="api-badge api-dry">The Odds API [dry]</span>}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Job Cards */}
      <div className="sync-jobs-grid">
        {jobs.map((job) => {
          const meta = JOB_META[job.jobName] ?? { label: job.jobName, icon: '⚙️', description: '' };
          const isTriggeringThis = triggeringJob === job.jobName;
          const result = triggerResults[job.jobName];

          return (
            <div key={job.jobName} className={`sync-job-card ${statusClass(job.lastStatus)}`}>
              <div className="sync-job-header">
                <div className="sync-job-title">
                  <span className="sync-job-icon">{meta.icon}</span>
                  <div>
                    <h3 className="sync-job-name">{meta.label}</h3>
                    <p className="sync-job-desc">{meta.description}</p>
                  </div>
                </div>
                <div className={`sync-status-badge ${statusClass(job.lastStatus)}`}>
                  {statusLabel(job.lastStatus)}
                </div>
              </div>

              <div className="sync-job-stats">
                <div className="sync-stat">
                  <span className="sync-stat-label">Última execução</span>
                  <span className="sync-stat-value">{formatRelative(job.lastRunAt)}</span>
                </div>
                <div className="sync-stat">
                  <span className="sync-stat-label">Horário</span>
                  <span className="sync-stat-value">{formatTime(job.lastRunAt)}</span>
                </div>
                <div className="sync-stat">
                  <span className="sync-stat-label">Próxima execução</span>
                  <span className="sync-stat-value">{formatTime(job.nextRunAt)}</span>
                </div>
                <div className="sync-stat">
                  <span className="sync-stat-label">Itens processados</span>
                  <span className="sync-stat-value sync-stat-highlight">{job.itemsProcessed}</span>
                </div>
              </div>

              {/* Trigger result feedback */}
              {result && (
                <div className={`sync-trigger-result ${result.status === 'ERROR' ? 'result-error' : 'result-success'}`}>
                  {result.message}
                </div>
              )}

              <div className="sync-job-actions">
                <button
                  className="sync-trigger-btn"
                  onClick={() => triggerJob(job.jobName, job.jobName)}
                  disabled={!!triggeringJob}
                >
                  {isTriggeringThis ? (
                    <><span className="btn-spinner" /> Executando...</>
                  ) : (
                    <>▶ Executar Agora</>
                  )}
                </button>

                <button
                  className="sync-logs-btn"
                  onClick={() => setActiveLogJob(activeLogJob === job.jobName ? null : job.jobName)}
                >
                  {activeLogJob === job.jobName ? '▲ Fechar Logs' : '📋 Ver Logs'}
                </button>
              </div>

              {/* Logs expandidos */}
              {activeLogJob === job.jobName && (
                <div className="sync-logs-panel">
                  <h4 className="sync-logs-title">Histórico recente</h4>
                  {job.recentLogs.length === 0 ? (
                    <p className="sync-logs-empty">Nenhum log disponível ainda.</p>
                  ) : (
                    <div className="sync-logs-list">
                      {job.recentLogs.map((log) => (
                        <div key={log.id} className={`sync-log-item ${statusClass(log.status)}`}>
                          <div className="sync-log-meta">
                            <span className={`sync-log-status ${statusClass(log.status)}`}>
                              {statusLabel(log.status)}
                            </span>
                            <span className="sync-log-time">{formatTime(log.startedAt)}</span>
                            <span className="sync-log-items">
                              ✅ {log.itemsOk} / ❌ {log.itemsError}
                            </span>
                          </div>
                          {log.message && (
                            <p className="sync-log-message">{log.message}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Global Logs Summary */}
      <div className="sync-all-logs">
        <h2 className="sync-section-title">📋 Log Global de Sincronizações</h2>
        <div className="sync-global-log-grid">
          {jobs.flatMap((j) => j.recentLogs).sort((a, b) =>
            new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
          ).slice(0, 15).map((log) => (
            <div key={log.id} className={`sync-global-log-item ${statusClass(log.status)}`}>
              <div className="sync-global-log-left">
                <span className="sync-global-log-job">{JOB_META[log.jobName]?.icon ?? '⚙️'} {JOB_META[log.jobName]?.label ?? log.jobName}</span>
                <span className={`sync-log-status ${statusClass(log.status)}`}>{statusLabel(log.status)}</span>
              </div>
              <div className="sync-global-log-right">
                <span className="sync-log-time">{formatTime(log.startedAt)}</span>
                {log.message && <span className="sync-log-message">{log.message}</span>}
              </div>
            </div>
          ))}
          {jobs.every((j) => j.recentLogs.length === 0) && (
            <div className="sync-logs-empty-global">
              <span>⏳</span>
              <p>Nenhuma sincronização executada ainda. Clique em "Executar Agora" em qualquer job para começar.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
