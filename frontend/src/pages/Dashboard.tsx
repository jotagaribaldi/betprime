import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import './Dashboard.css';

interface Team {
  name: string;
}

interface Match {
  homeTeam: Team;
  awayTeam: Team;
  date: string;
  competition: string | null;
}

interface Analysis {
  id: string;
  match: Match;
  homeWinProb: number;
  drawProb: number;
  awayWinProb: number;
  createdAt: string;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [recentAnalyses, setRecentAnalyses] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecent = async () => {
      try {
        const res = await api.get('/analyses');
        // Pegar apenas as 3 mais recentes
        setRecentAnalyses(res.data.slice(0, 3));
      } catch (err) {
        console.error('Erro ao carregar análises recentes:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRecent();
  }, []);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const pct = (val: number) => (val * 100).toFixed(0) + '%';

  return (
    <div className="dashboard">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">
            Motor de Decisão Estatística
            <span className="hero-gradient"> para Futebol</span>
          </h1>
          <p className="hero-subtitle">
            Analise partidas, identifique value bets estatisticamente defensáveis
            e gere bilhetes eficientes com modelos probabilísticos avançados.
          </p>
          <button
            className="btn btn-primary btn-lg"
            onClick={() => navigate('/analysis/new')}
            id="btn-new-analysis"
          >
            ⚽ Nova Análise
          </button>
        </div>
        <div className="hero-stats">
          <div className="hero-stat-card glass-card">
            <span className="hero-stat-icon">🧮</span>
            <span className="hero-stat-label">Modelo</span>
            <span className="hero-stat-value">Poisson</span>
          </div>
          <div className="hero-stat-card glass-card">
            <span className="hero-stat-icon">📊</span>
            <span className="hero-stat-label">Mercados</span>
            <span className="hero-stat-value">6+</span>
          </div>
          <div className="hero-stat-card glass-card">
            <span className="hero-stat-icon">🎯</span>
            <span className="hero-stat-label">Placares</span>
            <span className="hero-stat-value">81</span>
          </div>
        </div>
      </section>

      {/* Recent Analyses Section */}
      <section className="recent-section">
        <div className="section-header-flex">
          <h2 className="section-title">Últimas Simulações</h2>
          {recentAnalyses.length > 0 && (
            <button className="btn btn-ghost" onClick={() => navigate('/analyses')}>
              Ver Todas →
            </button>
          )}
        </div>

        {loading ? (
          <div className="recent-loading">Carregando últimas simulações...</div>
        ) : recentAnalyses.length === 0 ? (
          <div className="recent-empty glass-card">
            <p>Nenhuma simulação registrada no banco de dados.</p>
            <button className="btn btn-outline btn-sm" onClick={() => navigate('/analysis/new')}>
              Criar Primeira Análise
            </button>
          </div>
        ) : (
          <div className="recent-grid">
            {recentAnalyses.map(analysis => (
              <div 
                key={analysis.id} 
                className="recent-card glass-card"
                onClick={() => navigate('/analysis/new', { state: { savedAnalysisId: analysis.id } })}
              >
                <div className="recent-card-header">
                  <span className="recent-comp">{analysis.match.competition || 'Brasileirão'}</span>
                  <span className="recent-date">{formatDate(analysis.createdAt)}</span>
                </div>
                <div className="recent-match-title">
                  <span className="recent-team">{analysis.match.homeTeam.name}</span>
                  <span className="recent-vs">vs</span>
                  <span className="recent-team">{analysis.match.awayTeam.name}</span>
                </div>
                <div className="recent-probs">
                  <div className="recent-prob-item">
                    <span className="label">1</span>
                    <span className="val">{pct(analysis.homeWinProb)}</span>
                  </div>
                  <div className="recent-prob-item">
                    <span className="label">X</span>
                    <span className="val">{pct(analysis.drawProb)}</span>
                  </div>
                  <div className="recent-prob-item">
                    <span className="label">2</span>
                    <span className="val">{pct(analysis.awayWinProb)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Features Grid */}
      <section className="features-section">
        <h2 className="section-title">O que o sistema analisa</h2>
        <div className="features-grid">
          {[
            { icon: '🏠', title: '1X2', desc: 'Vitória mandante, empate ou vitória visitante com probabilidades calibradas' },
            { icon: '⬆️', title: 'Over/Under', desc: 'Linhas de 0.5 a 5.5 gols, derivadas da matriz de placares' },
            { icon: '⚽', title: 'BTTS', desc: 'Ambas marcam calculado pela distribuição conjunta' },
            { icon: '🔄', title: 'Dupla Chance', desc: '1X, X2 e 12 com probabilidades consistentes' },
            { icon: '🎯', title: 'Placares Exatos', desc: 'Matriz 9×9 com heatmap visual interativo' },
            { icon: '📈', title: 'Pesos Temporais', desc: 'Jogos recentes têm maior peso no cálculo' },
          ].map((feat, i) => (
            <div key={i} className="feature-card glass-card" style={{ animationDelay: `${i * 0.08}s` }}>
              <span className="feature-icon">{feat.icon}</span>
              <h3 className="feature-title">{feat.title}</h3>
              <p className="feature-desc">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Methodology */}
      <section className="method-section">
        <div className="card">
          <h2 className="section-title">Cadeia de Cálculo</h2>
          <div className="method-flow">
            {[
              'Dados', 'Forma Recente', 'Mandante/Visitante', 'Força Adversários',
              'Poisson', 'Matriz de Placares', 'Probabilidades', 'Mercados',
            ].map((step, i) => (
              <div key={i} className="method-step">
                <div className="method-step-number">{i + 1}</div>
                <span className="method-step-label">{step}</span>
                {i < 7 && <span className="method-arrow">→</span>}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
