import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import type {
  TeamData, H2HData, H2HRecord, GameRecord, Absence,
  AnalysisConfig, AnalysisResult,
} from '@statistics/types';
import { 
  DEFAULT_CONFIG, 
  runAnalysis,
  generateScoreMatrix, 
  calculateMatchResult, 
  calculateOverUnder, 
  calculateBTTS, 
  calculateDoubleChance, 
  calculateExactScores, 
  calculateGoalsDistribution 
} from '@statistics/index';
import GameHistoryForm from '../components/match/GameHistoryForm';
import H2HForm from '../components/match/H2HForm';
import AbsencesForm from '../components/match/AbsencesForm';
import ResultsView from '../components/results/ResultsView';
import TeamSearchInput from '../components/match/TeamSearchInput';
import api from '../services/api';
import './NewAnalysis.css';

type Step = 'match' | 'data' | 'results';
type DataTab = 'home' | 'away' | 'h2h' | 'absences';

function reconstructResult(
  homeTeamName: string,
  awayTeamName: string,
  lambdaHome: number,
  lambdaAway: number,
  matchDate: string,
  competition: string,
  stadium: string
): AnalysisResult {
  const maxGoals = 10;
  const scoreMatrix = generateScoreMatrix(lambdaHome, lambdaAway, maxGoals);
  
  const matchResult = calculateMatchResult(scoreMatrix);
  const overUnder = calculateOverUnder(scoreMatrix);
  const btts = calculateBTTS(scoreMatrix);
  const doubleChance = calculateDoubleChance(matchResult);
  const exactScores = calculateExactScores(scoreMatrix);
  const goalsDistribution = calculateGoalsDistribution(scoreMatrix);

  return {
    id: Date.now().toString(),
    homeTeam: homeTeamName,
    awayTeam: awayTeamName,
    matchDate,
    competition,
    stadium,
    lambdas: {
      lambdaHome,
      lambdaAway,
      expectedTotalGoals: lambdaHome + lambdaAway,
      breakdown: {
        homeAttack: 1,
        homeDefense: 1,
        awayAttack: 1,
        awayDefense: 1,
        homeAvgGoalsScored: lambdaHome,
        homeAvgGoalsConceded: lambdaAway,
        awayAvgGoalsScored: lambdaAway,
        awayAvgGoalsConceded: lambdaHome,
        h2hAdjustment: { home: 1, away: 1 },
        absenceAdjustment: { home: 1, away: 1 },
        sosAdjustment: { home: 1, away: 1 }
      }
    },
    scoreMatrix,
    markets: {
      matchResult,
      doubleChance,
      overUnder,
      btts,
      exactScores,
      goalsDistribution,
    },
    config: {
      maxGoals,
      homeAdvantage: 1.15,
      h2hWeight: 0.15,
      decayFactor: 0.92,
      leagueAvgGoals: 1.35,
      mode: 'basic',
      useXg: false,
      absenceImpacts: { low: 0.02, medium: 0.05, high: 0.10, very_high: 0.15 },
      gamesCount: 10,
    },
    createdAt: new Date().toISOString(),
  };
}

export default function NewAnalysis() {
  const navigate = useNavigate();
  const location = useLocation();
  const savedAnalysisId = location.state?.savedAnalysisId;
  const prefill = location.state?.prefill as {
    homeTeam?: string;
    awayTeam?: string;
    matchDate?: string;
    competition?: string;
    stadium?: string;
  } | undefined;

  const [step, setStep] = useState<Step>('match');
  const [dataTab, setDataTab] = useState<DataTab>('home');
  const [loadingSaved, setLoadingSaved] = useState(false);

  // Match info — inicializa com prefill se disponível (vindo de Jogos do Dia)
  const [homeTeamName, setHomeTeamName] = useState(prefill?.homeTeam ?? '');
  const [awayTeamName, setAwayTeamName] = useState(prefill?.awayTeam ?? '');
  const [matchDate, setMatchDate] = useState(prefill?.matchDate ?? '');
  const [competition, setCompetition] = useState(prefill?.competition ?? '');
  const [stadium, setStadium] = useState(prefill?.stadium ?? '');

  // Config
  const [gamesCount, setGamesCount] = useState<5 | 10 | 15 | 20 | 30>(10);

  // Data
  const [homeGames, setHomeGames] = useState<GameRecord[]>([]);
  const [awayGames, setAwayGames] = useState<GameRecord[]>([]);
  const [h2hMatches, setH2hMatches] = useState<H2HRecord[]>([]);
  const [homeAbsences, setHomeAbsences] = useState<Absence[]>([]);
  const [awayAbsences, setAwayAbsences] = useState<Absence[]>([]);

  // Results
  const [result, setResult] = useState<AnalysisResult | null>(null);

  // Load saved analysis if any
  useEffect(() => {
    if (savedAnalysisId) {
      const fetchSavedAnalysis = async () => {
        setLoadingSaved(true);
        try {
          const res = await api.get(`/analyses/${savedAnalysisId}`);
          const data = res.data;
          
          setHomeTeamName(data.match.homeTeam.name);
          setAwayTeamName(data.match.awayTeam.name);
          setMatchDate(data.match.date.split('T')[0]);
          setCompetition(data.match.competition || '');
          setStadium(data.match.stadium || '');

          const reconstructed = reconstructResult(
            data.match.homeTeam.name,
            data.match.awayTeam.name,
            data.lambdaHome,
            data.lambdaAway,
            data.match.date,
            data.match.competition || '',
            data.match.stadium || ''
          );

          setResult(reconstructed);
          setStep('results');
        } catch (err) {
          console.error('Erro ao buscar análise salva:', err);
          alert('Erro ao carregar análise salva.');
        } finally {
          setLoadingSaved(false);
        }
      };

      fetchSavedAnalysis();
    }
  }, [savedAnalysisId]);

  const canProceedToData = homeTeamName.trim() && awayTeamName.trim() && matchDate;

  const canRunAnalysis = homeGames.length >= 3 && awayGames.length >= 3;

  function handleRunAnalysis() {
    const homeTeam: TeamData = {
      name: homeTeamName,
      recentGames: homeGames,
      absences: homeAbsences,
    };
    const awayTeam: TeamData = {
      name: awayTeamName,
      recentGames: awayGames,
      absences: awayAbsences,
    };
    const h2h: H2HData | null = h2hMatches.length > 0
      ? { matches: h2hMatches, currentHomeTeam: homeTeamName }
      : null;

    const config: AnalysisConfig = {
      ...DEFAULT_CONFIG,
      gamesCount,
    };

    const analysisResult = runAnalysis(homeTeam, awayTeam, h2h, config, {
      date: matchDate,
      competition,
      stadium,
    });

    setResult(analysisResult);
    setStep('results');
  }

  if (loadingSaved) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '16px', color: 'var(--color-text-secondary)' }}>
        <div style={{ border: '3px solid rgba(59, 130, 246, 0.1)', borderTop: '3px solid #3b82f6', borderRadius: '50%', width: '32px', height: '32px', animation: 'spin 1s linear infinite' }}></div>
        <p>Carregando análise salva...</p>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div className="new-analysis">
      {/* Step Indicator */}
      <div className="steps-indicator">
        {[
          { key: 'match', label: 'Partida', icon: '⚽' },
          { key: 'data', label: 'Dados', icon: '📊' },
          { key: 'results', label: 'Resultados', icon: '🎯' },
        ].map((s, i) => (
          <div key={s.key} className={`step-item ${step === s.key ? 'active' : ''} ${
            (s.key === 'data' && (step === 'data' || step === 'results')) ||
            (s.key === 'results' && step === 'results') ||
            (s.key === 'match') ? 'completed' : ''
          }`}>
            <div className="step-circle">{s.icon}</div>
            <span className="step-label">{s.label}</span>
            {i < 2 && <div className="step-line" />}
          </div>
        ))}
      </div>

      {/* Step 1: Match Info */}
      {step === 'match' && (
        <div className="card animate-fade-in">
          <div className="card-header">
            <h2 className="card-title">Nova Análise</h2>
          </div>
          {prefill && (prefill.homeTeam || prefill.awayTeam) && (
            <div style={{
              margin: '0 0 var(--space-4) 0',
              padding: '10px 16px',
              background: 'rgba(59,130,246,0.08)',
              border: '1px solid rgba(59,130,246,0.25)',
              borderRadius: 'var(--radius-md)',
              fontSize: 'var(--text-sm)',
              color: '#93c5fd',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              🗓️ <span>Partida importada de <strong>Jogos do Dia</strong>. Verifique os dados e clique em Próximo.</span>
            </div>
          )}
          <div className="match-form">
            <div className="match-teams">
              <TeamSearchInput
                id="home-team"
                label="Mandante"
                placeholder="Ex: Grêmio"
                value={homeTeamName}
                onChange={setHomeTeamName}
              />
              <div className="vs-divider">VS</div>
              <TeamSearchInput
                id="away-team"
                label="Visitante"
                placeholder="Ex: São Paulo"
                value={awayTeamName}
                onChange={setAwayTeamName}
              />
            </div>

            <div className="match-details grid-3">
              <div className="input-group">
                <label htmlFor="match-date">Data da Partida</label>
                <input
                  id="match-date"
                  type="date"
                  className="input"
                  value={matchDate}
                  onChange={(e) => setMatchDate(e.target.value)}
                />
              </div>
              <div className="input-group">
                <label htmlFor="competition">Competição</label>
                <input
                  id="competition"
                  className="input"
                  placeholder="Ex: Brasileirão Série A"
                  value={competition}
                  onChange={(e) => setCompetition(e.target.value)}
                />
              </div>
              <div className="input-group">
                <label htmlFor="stadium">Estádio</label>
                <input
                  id="stadium"
                  className="input"
                  placeholder="Ex: Arena do Grêmio"
                  value={stadium}
                  onChange={(e) => setStadium(e.target.value)}
                />
              </div>
            </div>

            <div className="input-group" style={{ maxWidth: '200px' }}>
              <label htmlFor="games-count">Jogos a considerar</label>
              <select
                id="games-count"
                className="select"
                value={gamesCount}
                onChange={(e) => setGamesCount(Number(e.target.value) as any)}
              >
                <option value={5}>5 jogos</option>
                <option value={10}>10 jogos</option>
                <option value={15}>15 jogos</option>
                <option value={20}>20 jogos</option>
                <option value={30}>30 jogos</option>
              </select>
            </div>

            <div className="form-actions">
              <button
                className="btn btn-primary btn-lg"
                disabled={!canProceedToData}
                onClick={() => setStep('data')}
                id="btn-proceed-data"
              >
                Próximo: Inserir Dados →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Data Input */}
      {step === 'data' && (
        <div className="animate-fade-in">
          <div className="data-header">
            <h2>{homeTeamName} vs {awayTeamName}</h2>
            <div className="flex gap-3">
              <button className="btn btn-ghost" onClick={() => setStep('match')}>
                ← Voltar
              </button>
              <button
                className="btn btn-success btn-lg"
                disabled={!canRunAnalysis}
                onClick={handleRunAnalysis}
                id="btn-run-analysis"
              >
                🎯 Gerar Análise
              </button>
            </div>
          </div>

          {/* Data Tabs */}
          <div className="tabs" style={{ marginBottom: 'var(--space-6)' }}>
            {[
              { key: 'home', label: `📊 ${homeTeamName || 'Mandante'}`, count: homeGames.length },
              { key: 'away', label: `📊 ${awayTeamName || 'Visitante'}`, count: awayGames.length },
              { key: 'h2h', label: '⚔️ Confrontos', count: h2hMatches.length },
              { key: 'absences', label: '🚑 Desfalques', count: homeAbsences.length + awayAbsences.length },
            ].map((t) => (
              <button
                key={t.key}
                className={`tab ${dataTab === t.key ? 'active' : ''}`}
                onClick={() => setDataTab(t.key as DataTab)}
              >
                {t.label} {t.count > 0 && <span className="badge badge-blue" style={{ marginLeft: '4px' }}>{t.count}</span>}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="card">
            {dataTab === 'home' && (
              <GameHistoryForm
                teamName={homeTeamName}
                games={homeGames}
                onChange={setHomeGames}
                maxGames={gamesCount}
              />
            )}
            {dataTab === 'away' && (
              <GameHistoryForm
                teamName={awayTeamName}
                games={awayGames}
                onChange={setAwayGames}
                maxGames={gamesCount}
              />
            )}
            {dataTab === 'h2h' && (
              <H2HForm
                homeTeamName={homeTeamName}
                awayTeamName={awayTeamName}
                matches={h2hMatches}
                onChange={setH2hMatches}
              />
            )}
            {dataTab === 'absences' && (
              <AbsencesForm
                homeTeamName={homeTeamName}
                awayTeamName={awayTeamName}
                homeAbsences={homeAbsences}
                awayAbsences={awayAbsences}
                onHomeChange={setHomeAbsences}
                onAwayChange={setAwayAbsences}
              />
            )}
          </div>
        </div>
      )}

      {/* Step 3: Results */}
      {step === 'results' && result && (
        <div className="animate-fade-in">
          <div className="data-header">
            <h2>{result.homeTeam} vs {result.awayTeam}</h2>
            <div className="flex gap-3">
              <button className="btn btn-ghost" onClick={() => setStep('data')}>
                ← Editar Dados
              </button>
              <button className="btn btn-outline" onClick={() => { setStep('match'); setResult(null); navigate('/analysis/new', { state: null }); }}>
                Nova Análise
              </button>
            </div>
          </div>
          <ResultsView 
            result={result} 
            savedAnalysisId={savedAnalysisId} 
            onSaved={() => navigate('/analyses')}
          />
        </div>
      )}
    </div>
  );
}
