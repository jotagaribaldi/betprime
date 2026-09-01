import React from 'react';
import type { MonteCarloResult, DivergenceReport } from '@statistics/index';
import './MonteCarloPanel.css';

interface MonteCarloPanelProps {
  monteCarloResult: MonteCarloResult;
  divergenceReport: DivergenceReport;
  poissonProbs: {
    homeWin: number;
    draw: number;
    awayWin: number;
    over25: number;
    bttsYes: number;
  };
  dcProbs?: {
    homeWin: number;
    draw: number;
    awayWin: number;
    over25: number;
    bttsYes: number;
  };
  homeTeam: string;
  awayTeam: string;
}

function DivergenceBadge({ level }: { level: DivergenceReport['globalLevel'] }) {
  const config = {
    baixa:   { label: 'Baixa', cls: 'div-low',    icon: '✅' },
    moderada:{ label: 'Moderada', cls: 'div-mod', icon: '⚠️' },
    elevada: { label: 'Elevada', cls: 'div-high',  icon: '🔴' },
  }[level];

  return <span className={`div-badge ${config.cls}`}>{config.icon} Divergência {config.label}</span>;
}

function MarketComparisonRow({
  label, poisson, dc, mc, maxDeltaPP, level,
}: {
  label: string;
  poisson: number;
  dc: number;
  mc: number;
  maxDeltaPP: number;
  level: 'baixa' | 'moderada' | 'elevada';
}) {
  const all = [poisson, dc, mc];
  const max = Math.max(...all);
  const min = Math.min(...all);

  return (
    <tr>
      <td className="mc-market-name">{label}</td>
      <td className={`mc-prob ${Math.abs(poisson - mc) * 100 >= 4 ? 'mc-divergent' : ''}`}>
        {(poisson * 100).toFixed(1)}%
      </td>
      {dc !== undefined && (
        <td className={`mc-prob ${Math.abs(dc - mc) * 100 >= 4 ? 'mc-divergent' : ''}`}>
          {(dc * 100).toFixed(1)}%
        </td>
      )}
      <td className="mc-prob mc-mc-col">
        {(mc * 100).toFixed(1)}%
      </td>
      <td>
        <div className={`mc-delta-bar level-${level}`}>
          <span>{maxDeltaPP.toFixed(1)}pp</span>
        </div>
      </td>
    </tr>
  );
}

export default function MonteCarloPanel({
  monteCarloResult, divergenceReport, poissonProbs, dcProbs,
  homeTeam, awayTeam,
}: MonteCarloPanelProps) {
  const { markets: mc, simulations } = monteCarloResult;
  const factor = divergenceReport.confidenceReductionFactor;
  const reductionPct = Math.round((1 - factor) * 100);

  return (
    <div className="mc-panel">
      <div className="mc-header">
        <div>
          <h3 className="mc-title">Monte Carlo vs Poisson</h3>
          <p className="mc-subtitle">
            {simulations.toLocaleString('pt-BR')} simulações • {homeTeam} vs {awayTeam}
          </p>
        </div>
        <DivergenceBadge level={divergenceReport.globalLevel} />
      </div>

      {reductionPct > 0 && (
        <div className={`mc-confidence-alert level-${divergenceReport.globalLevel}`}>
          ⚡ A divergência entre modelos reduziu a confiança em <strong>{reductionPct}%</strong>.
          {' '}{divergenceReport.summary}
        </div>
      )}

      <div className="mc-table-wrapper">
        <table className="mc-table">
          <thead>
            <tr>
              <th>Mercado</th>
              <th>Poisson</th>
              {dcProbs && <th>Dixon-Coles</th>}
              <th className="mc-mc-col">Monte Carlo</th>
              <th>Δ Máx.</th>
            </tr>
          </thead>
          <tbody>
            {divergenceReport.markets.map(m => {
              const mcVal =
                m.market === 'Vitória Mandante' ? mc.homeWin :
                m.market === 'Empate' ? mc.draw :
                m.market === 'Vitória Visitante' ? mc.awayWin :
                m.market === 'Over 2.5' ? mc.over25 :
                m.market === 'BTTS Sim' ? mc.bttsYes : 0;

              return (
                <MarketComparisonRow
                  key={m.market}
                  label={m.market}
                  poisson={m.poisson}
                  dc={m.dixonColes}
                  mc={mcVal}
                  maxDeltaPP={m.maxDeltaPP}
                  level={m.level}
                />
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Goals Distribution */}
      <div className="mc-goals-dist">
        <h4 className="mc-goals-title">Distribuição de Gols Simulada</h4>
        <div className="mc-goals-bars">
          {monteCarloResult.goalsDistribution.slice(0, 9).map((prob, i) => (
            <div key={i} className="mc-goal-bar-col">
              <div className="mc-goal-bar-wrapper">
                <div
                  className="mc-goal-bar"
                  style={{ height: `${Math.max(4, prob * 300)}px` }}
                  title={`${(prob * 100).toFixed(1)}%`}
                />
              </div>
              <span className="mc-goal-label">{i === 8 ? '8+' : i}</span>
              <span className="mc-goal-pct">{(prob * 100).toFixed(0)}%</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mc-legend">
        <span className="mc-legend-item mc-legend-poisson">■ Poisson</span>
        {dcProbs && <span className="mc-legend-item mc-legend-dc">■ Dixon-Coles</span>}
        <span className="mc-legend-item mc-legend-mc">■ Monte Carlo</span>
        <span className="mc-legend-sep">•</span>
        <span className="mc-legend-note">
          Células em vermelho indicam divergência ≥ 4pp entre modelos
        </span>
      </div>
    </div>
  );
}
