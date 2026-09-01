import React, { useState } from 'react';
import type { AsianHandicapResult } from '@statistics/index';
import { calculateAHEV, ahFairOdd } from '@statistics/index';
import './AHPanel.css';

interface AHPanelProps {
  ahLines: AsianHandicapResult[];
  homeTeam: string;
  awayTeam: string;
  /** Odds disponíveis por linha (linha → odd do mandante) */
  homeOdds?: Record<string, number>;
  /** Odds disponíveis por linha (linha → odd do visitante) */
  awayOdds?: Record<string, number>;
}

const LINE_LABELS: Record<number, string> = {
  '-1.5': '-1.5', '-1.25': '-1.25', '-1': '-1', '-0.75': '-0.75',
  '-0.5': '-0.5', '-0.25': '-0.25', '0': '0 (DNB)',
  '0.25': '+0.25', '0.5': '+0.5', '0.75': '+0.75',
  '1': '+1', '1.25': '+1.25', '1.5': '+1.5',
};

function evClass(ev: number): string {
  if (ev >= 0.08) return 'ev-strong';
  if (ev >= 0.04) return 'ev-moderate';
  if (ev >= 0) return 'ev-marginal';
  return 'ev-negative';
}

function evLabel(ev: number): string {
  if (ev >= 0.08) return '🟢 Forte';
  if (ev >= 0.04) return '🟡 Moderado';
  if (ev >= 0) return '⚪ Marginal';
  return '🔴 Sem value';
}

export default function AHPanel({ ahLines, homeTeam, awayTeam, homeOdds = {}, awayOdds = {} }: AHPanelProps) {
  const [side, setSide] = useState<'home' | 'away'>('home');
  const [showAll, setShowAll] = useState(false);

  const team = side === 'home' ? homeTeam : awayTeam;
  const odds = side === 'home' ? homeOdds : awayOdds;

  const displayLines = showAll ? ahLines : ahLines.filter(l => Math.abs(l.line) <= 1);

  return (
    <div className="ah-panel">
      <div className="ah-header">
        <h3 className="ah-title">Handicap Asiático</h3>
        <p className="ah-subtitle">
          Probabilidades derivadas da score matrix — todas as linhas de {homeTeam} vs {awayTeam}
        </p>
        <div className="ah-side-toggle">
          <button
            className={`ah-toggle-btn ${side === 'home' ? 'active' : ''}`}
            onClick={() => setSide('home')}
          >
            {homeTeam}
          </button>
          <button
            className={`ah-toggle-btn ${side === 'away' ? 'active' : ''}`}
            onClick={() => setSide('away')}
          >
            {awayTeam}
          </button>
        </div>
      </div>

      <div className="ah-table-wrapper">
        <table className="ah-table">
          <thead>
            <tr>
              <th>Linha</th>
              <th>Vitória</th>
              <th>½ Vitória</th>
              <th>Push</th>
              <th>½ Derrota</th>
              <th>Derrota</th>
              <th>Odd Justa</th>
              {Object.keys(odds).length > 0 && <th>EV</th>}
            </tr>
          </thead>
          <tbody>
            {displayLines.map(line => {
              const outcome = side === 'home' ? line.home : line.away;
              const lineKey = String(line.line);
              const odd = odds[lineKey];
              const fairO = ahFairOdd(outcome);
              const ev = odd ? calculateAHEV(outcome, odd) : null;

              const lineLabel = LINE_LABELS[line.line] ?? String(line.line);
              const isZero = line.line === 0;

              return (
                <tr key={line.line} className={isZero ? 'ah-row-zero' : ''}>
                  <td className="ah-line-cell">
                    <span className={`ah-line-badge ${line.line < 0 ? 'negative' : line.line > 0 ? 'positive' : 'zero'}`}>
                      {lineLabel}
                    </span>
                  </td>
                  <td className="ah-prob-cell">
                    <div className="ah-prob-bar-wrapper">
                      <div className="ah-prob-bar" style={{ width: `${(outcome.win * 100).toFixed(0)}%`, background: 'var(--color-accent)' }} />
                      <span>{(outcome.win * 100).toFixed(1)}%</span>
                    </div>
                  </td>
                  <td>{outcome.halfWin > 0.001 ? `${(outcome.halfWin * 100).toFixed(1)}%` : '—'}</td>
                  <td>{outcome.push > 0.001 ? `${(outcome.push * 100).toFixed(1)}%` : '—'}</td>
                  <td>{outcome.halfLoss > 0.001 ? `${(outcome.halfLoss * 100).toFixed(1)}%` : '—'}</td>
                  <td className="ah-loss-cell">
                    <div className="ah-prob-bar-wrapper">
                      <div className="ah-prob-bar loss" style={{ width: `${(outcome.loss * 100).toFixed(0)}%` }} />
                      <span>{(outcome.loss * 100).toFixed(1)}%</span>
                    </div>
                  </td>
                  <td className="ah-fair-odd">{isFinite(fairO) ? fairO.toFixed(2) : '∞'}</td>
                  {Object.keys(odds).length > 0 && (
                    <td>
                      {ev !== null ? (
                        <span className={`ah-ev-badge ${evClass(ev)}`}>
                          {evLabel(ev)} ({ev >= 0 ? '+' : ''}{(ev * 100).toFixed(1)}%)
                        </span>
                      ) : (
                        <span className="ah-no-odd">—</span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <button className="ah-show-all-btn" onClick={() => setShowAll(!showAll)}>
        {showAll ? 'Mostrar menos linhas' : 'Mostrar todas as 13 linhas'}
      </button>

      <div className="ah-legend">
        <span>💡 <strong>Vitória:</strong> cobertura total</span>
        <span>⚡ <strong>½ Vitória:</strong> quarter-ball coberto (recebe metade do lucro)</span>
        <span>🔄 <strong>Push:</strong> devolução (AH 0)</span>
        <span>⚠️ <strong>½ Derrota:</strong> quarter-ball não coberto (devolve metade)</span>
      </div>
    </div>
  );
}
