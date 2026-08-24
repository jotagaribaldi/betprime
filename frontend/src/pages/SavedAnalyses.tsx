import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import './SavedAnalyses.css';

interface Team {
  name: string;
  shortName: string | null;
}

interface Match {
  id: string;
  homeTeam: Team;
  awayTeam: Team;
  date: string;
  competition: string | null;
}

interface Analysis {
  id: string;
  match: Match;
  lambdaHome: number;
  lambdaAway: number;
  homeWinProb: number;
  drawProb: number;
  awayWinProb: number;
  totalExpected: number;
  createdAt: string;
}

export default function SavedAnalyses() {
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAnalyses = async () => {
      try {
        const res = await api.get('/analyses');
        setAnalyses(res.data);
      } catch (err: any) {
        console.error(err);
        setError('Erro ao carregar análises salvas.');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalyses();
  }, []);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Tem certeza que deseja excluir esta análise?')) return;

    try {
      await api.delete(`/analyses/${id}`);
      setAnalyses(analyses.filter(a => a.id !== id));
    } catch (err: any) {
      console.error(err);
      alert('Erro ao excluir análise.');
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const pct = (val: number) => (val * 100).toFixed(1) + '%';

  if (loading) {
    return (
      <div className="saved-loading">
        <div className="spinner"></div>
        <p>Carregando análises salvas...</p>
      </div>
    );
  }

  return (
    <div className="saved-analyses">
      <div className="page-header">
        <div>
          <h1 className="page-title">Análises Salvas</h1>
          <p className="page-description">Histórico de simulações e previsões probabilísticas geradas</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/analysis/new')}>
          ⚽ Nova Análise
        </button>
      </div>

      {error && <div className="saved-error">⚠️ {error}</div>}

      {analyses.length === 0 ? (
        <div className="empty-state-card">
          <span className="empty-icon">📊</span>
          <h2>Nenhuma análise salva</h2>
          <p>Você ainda não salvou nenhuma simulação. Comece criando e configurando uma nova partida.</p>
          <button className="btn btn-primary" onClick={() => navigate('/analysis/new')}>
            Começar Agora
          </button>
        </div>
      ) : (
        <div className="analyses-grid">
          {analyses.map(analysis => (
            <div
              key={analysis.id}
              className="analysis-card"
              onClick={() => navigate(`/analysis/new`, { state: { savedAnalysisId: analysis.id } })}
            >
              <div className="analysis-card-header">
                <span className="competition-badge">
                  {analysis.match.competition || 'Competição'}
                </span>
                <span className="date-badge">{formatDate(analysis.createdAt)}</span>
              </div>

              <div className="teams-comparison">
                <div className="team-item">
                  <span className="team-name">{analysis.match.homeTeam.name}</span>
                  <span className="team-lambda">λ: {analysis.lambdaHome.toFixed(2)}</span>
                </div>
                <div className="vs-badge">VS</div>
                <div className="team-item">
                  <span className="team-name">{analysis.match.awayTeam.name}</span>
                  <span className="team-lambda">λ: {analysis.lambdaAway.toFixed(2)}</span>
                </div>
              </div>

              <div className="probabilities-bar-container">
                <div className="prob-labels">
                  <span>Mandante: {pct(analysis.homeWinProb)}</span>
                  <span>Empate: {pct(analysis.drawProb)}</span>
                  <span>Visitante: {pct(analysis.awayWinProb)}</span>
                </div>
                <div className="segmented-bar">
                  <div
                    className="bar-segment home"
                    style={{ width: `${analysis.homeWinProb * 100}%` }}
                    title={`Mandante: ${pct(analysis.homeWinProb)}`}
                  ></div>
                  <div
                    className="bar-segment draw"
                    style={{ width: `${analysis.drawProb * 100}%` }}
                    title={`Empate: ${pct(analysis.drawProb)}`}
                  ></div>
                  <div
                    className="bar-segment away"
                    style={{ width: `${analysis.awayWinProb * 100}%` }}
                    title={`Visitante: ${pct(analysis.awayWinProb)}`}
                  ></div>
                </div>
              </div>

              <div className="analysis-card-footer">
                <div className="stat-pill">
                  <span>Gols Esperados:</span>
                  <strong>{analysis.totalExpected.toFixed(2)}</strong>
                </div>
                <button
                  className="btn-delete-analysis"
                  onClick={(e) => handleDelete(analysis.id, e)}
                  title="Excluir Análise"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
