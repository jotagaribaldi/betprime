import { useState } from 'react';
import type { Absence, AbsenceImpact, AbsenceReason } from '@statistics/types';
import './MatchForms.css';

interface Props {
  homeTeamName: string;
  awayTeamName: string;
  homeAbsences: Absence[];
  awayAbsences: Absence[];
  onHomeChange: (a: Absence[]) => void;
  onAwayChange: (a: Absence[]) => void;
}

const impactLabels: Record<AbsenceImpact, string> = {
  low: '🟢 Baixo', medium: '🟡 Médio', high: '🟠 Alto', very_high: '🔴 Muito Alto',
};

const reasonLabels: Record<AbsenceReason, string> = {
  injury: '🚑 Lesão', suspension: '🟥 Suspensão', rested: '💤 Poupado', doubt: '❓ Dúvida',
};

const positionLabels = {
  goalkeeper: 'Goleiro', defender: 'Zagueiro', midfielder: 'Meio-campo', forward: 'Atacante',
};

type Position = 'goalkeeper' | 'defender' | 'midfielder' | 'forward';

function AbsenceInput({ teamName, absences, onChange }: {
  teamName: string; absences: Absence[]; onChange: (a: Absence[]) => void;
}) {
  const [name, setName] = useState('');
  const [position, setPosition] = useState<Position>('forward');
  const [reason, setReason] = useState<AbsenceReason>('injury');
  const [impact, setImpact] = useState<AbsenceImpact>('medium');

  function add() {
    if (!name.trim()) return;
    onChange([...absences, { playerName: name, position, reason, impact }]);
    setName('');
  }

  return (
    <div className="absence-section">
      <div className="absence-section-title">{teamName}</div>
      <div className="absence-add-row">
        <div className="input-group" style={{ flex: 2 }}>
          <label>Jogador</label>
          <input className="input" placeholder="Nome do jogador" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="input-group">
          <label>Posição</label>
          <select className="select" value={position} onChange={(e) => setPosition(e.target.value as Position)}>
            {Object.entries(positionLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="input-group">
          <label>Motivo</label>
          <select className="select" value={reason} onChange={(e) => setReason(e.target.value as AbsenceReason)}>
            {Object.entries(reasonLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="input-group">
          <label>Impacto</label>
          <select className="select" value={impact} onChange={(e) => setImpact(e.target.value as AbsenceImpact)}>
            {Object.entries(impactLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="input-group" style={{ justifyContent: 'flex-end' }}>
          <label>&nbsp;</label>
          <button className="btn btn-primary btn-sm" onClick={add} disabled={!name.trim()}>+ Adicionar</button>
        </div>
      </div>

      {absences.length > 0 ? (
        <div className="absence-list">
          {absences.map((a, i) => (
            <div key={i} className="absence-chip">
              <span>{a.playerName}</span>
              <span className="text-muted">({positionLabels[a.position]})</span>
              <span>{reasonLabels[a.reason]}</span>
              <span>{impactLabels[a.impact]}</span>
              <button className="remove-btn" onClick={() => onChange(absences.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-muted" style={{ fontSize: 'var(--text-sm)', padding: 'var(--space-3)' }}>
          Nenhum desfalque informado — não considerado no modelo.
        </p>
      )}
    </div>
  );
}

export default function AbsencesForm(props: Props) {
  return (
    <div>
      <div className="form-section-header">
        <h3>Desfalques e Escalações</h3>
      </div>
      <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 'var(--space-6)' }}>
        Informe jogadores ausentes. Atacantes ausentes reduzem gols esperados;
        zagueiros/goleiros ausentes aumentam gols esperados do adversário.
        Se os dados não forem fornecidos, o modelo informa "Não considerado".
      </p>
      <AbsenceInput teamName={props.homeTeamName} absences={props.homeAbsences} onChange={props.onHomeChange} />
      <AbsenceInput teamName={props.awayTeamName} absences={props.awayAbsences} onChange={props.onAwayChange} />
    </div>
  );
}
