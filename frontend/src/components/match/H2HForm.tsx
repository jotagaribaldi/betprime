import { useState } from 'react';
import type { H2HRecord } from '@statistics/types';
import './MatchForms.css';

interface Props {
  homeTeamName: string;
  awayTeamName: string;
  matches: H2HRecord[];
  onChange: (matches: H2HRecord[]) => void;
}

export default function H2HForm({ homeTeamName, awayTeamName, matches, onChange }: Props) {
  const [homeGoals, setHomeGoals] = useState(0);
  const [awayGoals, setAwayGoals] = useState(0);
  const [homeTeam, setHomeTeam] = useState(homeTeamName);
  const [comp, setComp] = useState('');
  const [date, setDate] = useState('');

  function addMatch() {
    const record: H2HRecord = {
      homeGoals, awayGoals, homeTeam, competition: comp, date,
    };
    onChange([...matches, record]);
    setHomeGoals(0); setAwayGoals(0); setComp(''); setDate('');
  }

  return (
    <div className="h2h-form">
      <div className="form-section-header">
        <h3>Confrontos Diretos (H2H)</h3>
        <span className="text-muted text-mono">{matches.length} jogos</span>
      </div>

      <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 'var(--space-4)' }}>
        Os confrontos diretos têm peso menor no modelo (padrão: 15%) pois amostra é normalmente pequena,
        escalações e contextos mudam.
      </p>

      <div className="h2h-add-row">
        <div className="input-group">
          <label>Mandante</label>
          <select className="select" value={homeTeam} onChange={(e) => setHomeTeam(e.target.value)}>
            <option value={homeTeamName}>{homeTeamName}</option>
            <option value={awayTeamName}>{awayTeamName}</option>
          </select>
        </div>
        <div className="input-group" style={{ width: '80px' }}>
          <label>GM</label>
          <input className="input text-center" type="number" min={0} value={homeGoals}
            onChange={(e) => setHomeGoals(parseInt(e.target.value) || 0)} />
        </div>
        <span style={{ padding: 'var(--space-3)', color: 'var(--color-text-muted)', fontWeight: 700, alignSelf: 'flex-end' }}>×</span>
        <div className="input-group" style={{ width: '80px' }}>
          <label>GV</label>
          <input className="input text-center" type="number" min={0} value={awayGoals}
            onChange={(e) => setAwayGoals(parseInt(e.target.value) || 0)} />
        </div>
        <div className="input-group">
          <label>Competição</label>
          <input className="input" placeholder="Ex: Brasileirão" value={comp}
            onChange={(e) => setComp(e.target.value)} />
        </div>
        <div className="input-group">
          <label>Data</label>
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="input-group" style={{ justifyContent: 'flex-end' }}>
          <label>&nbsp;</label>
          <button className="btn btn-primary btn-sm" onClick={addMatch}>+ Adicionar</button>
        </div>
      </div>

      {matches.length > 0 && (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>#</th><th>Mandante</th><th>Placar</th><th>Visitante</th><th>Competição</th><th>Data</th><th></th></tr>
            </thead>
            <tbody>
              {matches.map((m, i) => {
                const visitor = m.homeTeam === homeTeamName ? awayTeamName : homeTeamName;
                return (
                  <tr key={i}>
                    <td className="text-muted">{i + 1}</td>
                    <td className="font-medium">{m.homeTeam}</td>
                    <td><span className="badge badge-blue">{m.homeGoals} × {m.awayGoals}</span></td>
                    <td className="font-medium">{visitor}</td>
                    <td className="text-muted">{m.competition}</td>
                    <td className="text-mono text-muted">{m.date}</td>
                    <td><button className="btn btn-ghost btn-sm" onClick={() => onChange(matches.filter((_, j) => j !== i))}>✕</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {matches.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">⚔️</div>
          <div className="empty-state-title">Nenhum confronto cadastrado</div>
          <div className="empty-state-text">Opcional — adicione confrontos diretos recentes entre as equipes.</div>
        </div>
      )}
    </div>
  );
}
