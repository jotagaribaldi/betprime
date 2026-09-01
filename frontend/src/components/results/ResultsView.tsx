import type { AnalysisResult } from '@statistics/types';
import OddsEvaluation from './OddsEvaluation';
import AHPanel from './AHPanel';
import TicketsPanel from './TicketsPanel';
import MonteCarloPanel from './MonteCarloPanel';
import './ResultsView.css';

interface Props {
  result: AnalysisResult;
  savedAnalysisId?: string;
  onSaved?: () => void;
}

function pct(value: number): string {
  return (value * 100).toFixed(1) + '%';
}

function getHeatColor(value: number, max: number): string {
  const intensity = Math.min(value / max, 1);
  if (intensity < 0.15) return 'rgba(59, 130, 246, 0.05)';
  if (intensity < 0.3) return 'rgba(59, 130, 246, 0.15)';
  if (intensity < 0.5) return 'rgba(59, 130, 246, 0.3)';
  if (intensity < 0.7) return 'rgba(139, 92, 246, 0.45)';
  return 'rgba(239, 68, 68, 0.5)';
}

export default function ResultsView({ result, savedAnalysisId, onSaved }: Props) {
  const { markets, lambdas, scoreMatrix } = result;
  const { matchResult, doubleChance, overUnder, btts, exactScores, goalsDistribution } = markets;

  // Find max value in matrix for heatmap
  let matrixMax = 0;
  for (const row of scoreMatrix) for (const cell of row) if (cell > matrixMax) matrixMax = cell;

  return (
    <div className="results-view">
      {/* Top Summary */}
      <div className="results-summary">
        <div className="result-team home">
          <span className="team-name">{result.homeTeam}</span>
          <span className="team-prob">{pct(matchResult.homeWin)}</span>
          <div className="prob-bar">
            <div className="prob-bar-fill" style={{ width: pct(matchResult.homeWin), background: 'var(--gradient-primary)' }} />
          </div>
        </div>
        <div className="result-draw">
          <span className="draw-label">Empate</span>
          <span className="draw-prob">{pct(matchResult.draw)}</span>
        </div>
        <div className="result-team away">
          <span className="team-name">{result.awayTeam}</span>
          <span className="team-prob">{pct(matchResult.awayWin)}</span>
          <div className="prob-bar">
            <div className="prob-bar-fill" style={{ width: pct(matchResult.awayWin), background: 'var(--gradient-danger)' }} />
          </div>
        </div>
      </div>

      {/* Lambda Stats */}
      <div className="lambda-stats">
        <div className="stat-card">
          <span className="stat-label">λ {result.homeTeam}</span>
          <span className="stat-value text-accent">{lambdas.lambdaHome.toFixed(2)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">λ {result.awayTeam}</span>
          <span className="stat-value" style={{ color: 'var(--color-purple)' }}>{lambdas.lambdaAway.toFixed(2)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Esperado</span>
          <span className="stat-value text-green">{lambdas.expectedTotalGoals.toFixed(2)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Modelo</span>
          <span className="stat-value text-accent" style={{ fontSize: 'var(--text-sm)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
            Poisson
            {result.dcScoreMatrix && (
              <span style={{ fontSize: '10px', color: 'var(--color-purple)', fontWeight: 600 }}>+ Dixon-Coles</span>
            )}
          </span>
        </div>
        {result.modelConfidence !== undefined && (
          <div className="stat-card" style={{ borderColor: result.modelConfidence >= 70 ? 'rgba(34,197,94,0.3)' : result.modelConfidence >= 40 ? 'rgba(245,158,11,0.3)' : 'rgba(239,68,68,0.3)' }}>
            <span className="stat-label">Confiança</span>
            <span className="stat-value" style={{ color: result.modelConfidence >= 70 ? 'var(--color-green)' : result.modelConfidence >= 40 ? '#f59e0b' : 'var(--color-red)', fontSize: 'var(--text-lg)' }}>
              {result.modelConfidence.toFixed(0)}/100
            </span>
            <span style={{ fontSize: '10px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
              {result.modelConfidenceLabel}
            </span>
          </div>
        )}
      </div>

      {/* Markets Grid */}
      <div className="markets-grid">
        {/* 1X2 Card */}
        <div className="card market-card">
          <div className="card-header"><h3 className="card-title">🏠 1X2</h3></div>
          <div className="market-rows">
            <MarketRow label={result.homeTeam} prob={matchResult.homeWin} />
            <MarketRow label="Empate" prob={matchResult.draw} />
            <MarketRow label={result.awayTeam} prob={matchResult.awayWin} />
          </div>
        </div>

        {/* Double Chance */}
        <div className="card market-card">
          <div className="card-header"><h3 className="card-title">🔄 Dupla Chance</h3></div>
          <div className="market-rows">
            <MarketRow label="1X" prob={doubleChance.homeOrDraw} />
            <MarketRow label="X2" prob={doubleChance.awayOrDraw} />
            <MarketRow label="12" prob={doubleChance.homeOrAway} />
          </div>
        </div>

        {/* BTTS */}
        <div className="card market-card">
          <div className="card-header"><h3 className="card-title">⚽ Ambas Marcam</h3></div>
          <div className="market-rows">
            <MarketRow label="Sim" prob={btts.yes} />
            <MarketRow label="Não" prob={btts.no} />
          </div>
        </div>

        {/* Over/Under */}
        <div className="card market-card market-card-wide">
          <div className="card-header"><h3 className="card-title">⬆️ Over/Under</h3></div>
          <div className="ou-grid">
            {overUnder.map((ou) => (
              <div key={ou.line} className="ou-row">
                <span className="ou-line">{ou.line}</span>
                <div className="ou-bars">
                  <div className="ou-bar-container">
                    <span className="ou-label">Over</span>
                    <div className="prob-bar"><div className="prob-bar-fill" style={{ width: pct(ou.over), background: 'var(--color-green)' }} /></div>
                    <span className="ou-value text-green">{pct(ou.over)}</span>
                  </div>
                  <div className="ou-bar-container">
                    <span className="ou-label">Under</span>
                    <div className="prob-bar"><div className="prob-bar-fill" style={{ width: pct(ou.under), background: 'var(--color-red)' }} /></div>
                    <span className="ou-value text-red">{pct(ou.under)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Goals Distribution */}
      <div className="card">
        <div className="card-header"><h3 className="card-title">📊 Distribuição de Gols</h3></div>
        <div className="goals-chart">
          {goalsDistribution.distribution.map((prob, k) => (
            <div key={k} className="goal-bar-item">
              <div className="goal-bar-wrapper">
                <div className="goal-bar-fill" style={{ height: `${Math.max(prob * 400, 4)}px`, background: 'var(--gradient-primary)' }} />
              </div>
              <span className="goal-bar-label">{k}</span>
              <span className="goal-bar-value">{pct(prob)}</span>
            </div>
          ))}
          <div className="goal-bar-item">
            <div className="goal-bar-wrapper">
              <div className="goal-bar-fill" style={{ height: `${Math.max(goalsDistribution.sixPlus * 400, 4)}px`, background: 'var(--color-purple)' }} />
            </div>
            <span className="goal-bar-label">6+</span>
            <span className="goal-bar-value">{pct(goalsDistribution.sixPlus)}</span>
          </div>
        </div>
      </div>

      {/* Score Matrix */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">📋 Matriz de Placares</h3>
          <span className="text-muted text-mono" style={{ fontSize: 'var(--text-xs)' }}>
            {scoreMatrix.length}×{scoreMatrix[0]?.length} — Clique em um placar
          </span>
        </div>
        <div className="matrix-wrapper">
          <div className="matrix-corner" />
          <div className="matrix-header-row">
            {Array.from({ length: Math.min(scoreMatrix[0]?.length ?? 0, 7) }, (_, j) => (
              <div key={j} className="matrix-header-cell">{result.awayTeam.slice(0, 3)} {j}</div>
            ))}
          </div>
          {scoreMatrix.slice(0, 7).map((row, i) => (
            <div key={i} className="matrix-row">
              <div className="matrix-row-label">{result.homeTeam.slice(0, 3)} {i}</div>
              {row.slice(0, 7).map((cell, j) => (
                <div
                  key={j}
                  className="score-cell"
                  style={{ background: getHeatColor(cell, matrixMax) }}
                  title={`${i}×${j}: ${pct(cell)}`}
                >
                  {(cell * 100).toFixed(1)}%
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Top Exact Scores */}
      <div className="card">
        <div className="card-header"><h3 className="card-title">🎯 Placares Mais Prováveis</h3></div>
        <div className="exact-scores-grid">
          {exactScores.slice(0, 12).map((s, i) => (
            <div key={i} className="exact-score-card">
              <span className="exact-rank">#{i + 1}</span>
              <span className="exact-score">{s.homeGoals} × {s.awayGoals}</span>
              <span className="exact-prob">{pct(s.probability)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Odds and EV evaluation */}
      <OddsEvaluation 
        result={result} 
        savedAnalysisId={savedAnalysisId} 
        onSaved={onSaved} 
      />

      {/* Fase 4: Handicap Asiático */}
      {markets.asianHandicap && markets.asianHandicap.length > 0 && (
        <AHPanel
          ahLines={markets.asianHandicap}
          homeTeam={result.homeTeam}
          awayTeam={result.awayTeam}
        />
      )}

      {/* Fase 4: Monte Carlo + Divergência */}
      {result.monteCarloResult && result.divergenceReport && (
        <MonteCarloPanel
          monteCarloResult={result.monteCarloResult}
          divergenceReport={result.divergenceReport}
          poissonProbs={{
            homeWin: markets.matchResult.homeWin,
            draw: markets.matchResult.draw,
            awayWin: markets.matchResult.awayWin,
            over25: markets.overUnder.find(o => o.line === 2.5)?.over ?? 0,
            bttsYes: markets.btts.yes,
          }}
          homeTeam={result.homeTeam}
          awayTeam={result.awayTeam}
        />
      )}

      {/* Fase 4: Bilhetes Gerados */}
      <TicketsPanel
        tickets={result.generatedTickets ?? []}
        homeTeam={result.homeTeam}
        awayTeam={result.awayTeam}
      />

      {/* Disclaimer */}
      <div className="disclaimer-box">
        <p>⚠️ <strong>Atenção:</strong> Todas as probabilidades apresentadas são estimativas baseadas em modelo
        estatístico (Poisson) e dados históricos informados. Não existe garantia de resultado.
        Estas informações são para fins educacionais e analíticos.</p>
      </div>
    </div>
  );
}

function MarketRow({ label, prob }: { label: string; prob: number }) {
  return (
    <div className="market-row">
      <span className="market-label">{label}</span>
      <div className="prob-bar" style={{ flex: 1 }}>
        <div className="prob-bar-fill" style={{
          width: pct(prob),
          background: prob > 0.5 ? 'var(--color-green)' : prob > 0.3 ? 'var(--color-accent)' : 'var(--color-text-muted)',
        }} />
      </div>
      <span className="prob-value">{pct(prob)}</span>
    </div>
  );
}
