import { useState } from 'react';
import type { GameRecord } from '@statistics/types';
import './MatchForms.css';

interface Props {
  teamName: string;
  games: GameRecord[];
  onChange: (games: GameRecord[]) => void;
  maxGames: number;
}

const emptyGame = (): Partial<GameRecord> => ({
  opponent: '', goalsScored: 0, goalsConceded: 0,
  isHome: true, competition: '', date: '',
});

export default function GameHistoryForm({ teamName, games, onChange, maxGames }: Props) {
  const [draft, setDraft] = useState<Partial<GameRecord>>(emptyGame());

  function addGame() {
    if (!draft.opponent || draft.date === undefined) return;
    const game: GameRecord = {
      opponent: draft.opponent || '',
      goalsScored: draft.goalsScored ?? 0,
      goalsConceded: draft.goalsConceded ?? 0,
      isHome: draft.isHome ?? true,
      competition: draft.competition || '',
      date: draft.date || '',
    };
    onChange([...games, game]);
    setDraft(emptyGame());
  }

  function removeGame(index: number) {
    onChange(games.filter((_, i) => i !== index));
  }

  const totalScored = games.reduce((s, g) => s + g.goalsScored, 0);
  const totalConceded = games.reduce((s, g) => s + g.goalsConceded, 0);

  return (
    <div className="game-history-form">
      <div className="form-section-header">
        <h3>Últimos jogos — {teamName}</h3>
        <span className="text-muted text-mono">{games.length}/{maxGames}</span>
      </div>

      {/* Stats Summary */}
      {games.length > 0 && (
        <div className="mini-stats">
          <div className="stat-card">
            <span className="stat-label">Jogos</span>
            <span className="stat-value text-accent">{games.length}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Gols Marcados</span>
            <span className="stat-value text-green">{totalScored}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Gols Sofridos</span>
            <span className="stat-value text-red">{totalConceded}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Média GM</span>
            <span className="stat-value text-accent">{(totalScored / games.length).toFixed(2)}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Média GS</span>
            <span className="stat-value" style={{color: 'var(--color-yellow-text)'}}>{(totalConceded / games.length).toFixed(2)}</span>
          </div>
        </div>
      )}

      {/* Add Game Form */}
      {games.length < maxGames && (
        <div className="add-game-form">
          <div className="add-game-row">
            <div className="input-group" style={{ flex: 2 }}>
              <label>Adversário</label>
              <input
                className="input"
                placeholder="Nome do adversário"
                value={draft.opponent}
                onChange={(e) => setDraft({ ...draft, opponent: e.target.value })}
              />
            </div>
            <div className="input-group" style={{ flex: 0.7 }}>
              <label>GM</label>
              <input
                className="input text-center"
                type="number"
                min={0}
                max={20}
                value={draft.goalsScored}
                onChange={(e) => setDraft({ ...draft, goalsScored: parseInt(e.target.value) || 0 })}
              />
            </div>
            <div className="input-group" style={{ flex: 0.7 }}>
              <label>GS</label>
              <input
                className="input text-center"
                type="number"
                min={0}
                max={20}
                value={draft.goalsConceded}
                onChange={(e) => setDraft({ ...draft, goalsConceded: parseInt(e.target.value) || 0 })}
              />
            </div>
            <div className="input-group" style={{ flex: 1 }}>
              <label>Local</label>
              <select
                className="select"
                value={draft.isHome ? 'home' : 'away'}
                onChange={(e) => setDraft({ ...draft, isHome: e.target.value === 'home' })}
              >
                <option value="home">🏠 Casa</option>
                <option value="away">✈️ Fora</option>
              </select>
            </div>
            <div className="input-group" style={{ flex: 1.5 }}>
              <label>Competição</label>
              <input
                className="input"
                placeholder="Ex: Brasileirão"
                value={draft.competition}
                onChange={(e) => setDraft({ ...draft, competition: e.target.value })}
              />
            </div>
            <div className="input-group" style={{ flex: 1 }}>
              <label>Data</label>
              <input
                className="input"
                type="date"
                value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })}
              />
            </div>
            <div className="input-group" style={{ justifyContent: 'flex-end' }}>
              <label>&nbsp;</label>
              <button className="btn btn-primary btn-sm" onClick={addGame} disabled={!draft.opponent}>
                + Adicionar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Games List */}
      {games.length > 0 && (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Adversário</th>
                <th>Placar</th>
                <th>Local</th>
                <th>Competição</th>
                <th>Data</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {games.map((g, i) => {
                const won = g.goalsScored > g.goalsConceded;
                const lost = g.goalsScored < g.goalsConceded;
                return (
                  <tr key={i}>
                    <td className="text-muted">{i + 1}</td>
                    <td>{g.opponent}</td>
                    <td>
                      <span className={`badge ${won ? 'badge-green' : lost ? 'badge-red' : 'badge-yellow'}`}>
                        {g.goalsScored} × {g.goalsConceded}
                      </span>
                    </td>
                    <td>{g.isHome ? '🏠 Casa' : '✈️ Fora'}</td>
                    <td className="text-muted">{g.competition}</td>
                    <td className="text-mono text-muted">{g.date}</td>
                    <td>
                      <button className="btn btn-ghost btn-sm" onClick={() => removeGame(i)}>✕</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {games.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <div className="empty-state-title">Nenhum jogo cadastrado</div>
          <div className="empty-state-text">
            Adicione os últimos jogos de {teamName} para gerar a análise.
            Mínimo de 3 jogos necessários.
          </div>
        </div>
      )}
    </div>
  );
}
