import React, { useState } from 'react';
import type { GeneratedTicket, TicketBet } from '@statistics/index';
import './TicketsPanel.css';

interface TicketsPanelProps {
  tickets: GeneratedTicket[];
  homeTeam: string;
  awayTeam: string;
}

function EvBadge({ ev }: { ev: number }) {
  const pct = (ev * 100).toFixed(1);
  const cls = ev >= 0.08 ? 'strong' : ev >= 0.04 ? 'moderate' : ev >= 0 ? 'marginal' : 'negative';
  return (
    <span className={`ticket-ev-badge ${cls}`}>
      EV {ev >= 0 ? '+' : ''}{pct}%
    </span>
  );
}

function BetRow({ bet }: { bet: TicketBet }) {
  return (
    <div className="ticket-bet-row">
      <div className="ticket-bet-info">
        <span className="ticket-bet-label">{bet.label}</span>
        <span className={`ticket-bet-risk risk-${bet.risk.toLowerCase()}`}>{bet.risk}</span>
      </div>
      <div className="ticket-bet-odds">
        <span className="ticket-bet-odd">{bet.odd.toFixed(2)}</span>
        <span className="ticket-bet-prob">{(bet.probability * 100).toFixed(1)}%</span>
        <span className="ticket-bet-fair">justa: {bet.fairOdd.toFixed(2)}</span>
      </div>
    </div>
  );
}

function TicketCard({ ticket }: { ticket: GeneratedTicket }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`ticket-card profile-${ticket.profile}`} style={{ '--ticket-color': ticket.color } as React.CSSProperties}>
      <div className="ticket-card-header">
        <div className="ticket-profile-badge" style={{ background: ticket.color }}>
          {ticket.profileLabel}
        </div>
        <div className="ticket-header-right">
          {ticket.isRobust && <span className="ticket-robust-badge">🛡️ Robusto</span>}
          <EvBadge ev={ticket.ticketEV} />
        </div>
      </div>

      <p className="ticket-description">{ticket.description}</p>

      <div className="ticket-bets">
        {ticket.bets.map((bet, i) => (
          <BetRow key={i} bet={bet} />
        ))}
      </div>

      <div className="ticket-stats">
        <div className="ticket-stat">
          <span className="ticket-stat-label">Prob. Conjunta</span>
          <span className="ticket-stat-value">{(ticket.jointProbability * 100).toFixed(1)}%</span>
        </div>
        <div className="ticket-stat">
          <span className="ticket-stat-label">Odd Combinada</span>
          <span className="ticket-stat-value">{ticket.combinedOdd.toFixed(2)}</span>
        </div>
        <div className="ticket-stat">
          <span className="ticket-stat-label">EV do Bilhete</span>
          <span className={`ticket-stat-value ${ticket.ticketEV >= 0 ? 'positive' : 'negative'}`}>
            {ticket.ticketEV >= 0 ? '+' : ''}{(ticket.ticketEV * 100).toFixed(1)}%
          </span>
        </div>
      </div>

      <button className="ticket-expand-btn" onClick={() => setExpanded(!expanded)}>
        {expanded ? '▲ Ocultar justificativa' : '▼ Ver justificativa'}
      </button>
      {expanded && (
        <div className="ticket-justification">
          <p>{ticket.justification}</p>
          <p className="ticket-disclaimer">
            ⚠️ A probabilidade conjunta é calculada diretamente da distribuição de placares, 
            não pela multiplicação das probabilidades individuais — considerando correlações entre os mercados.
          </p>
        </div>
      )}
    </div>
  );
}

export default function TicketsPanel({ tickets, homeTeam, awayTeam }: TicketsPanelProps) {
  if (!tickets || tickets.length === 0) {
    return (
      <div className="tickets-panel">
        <div className="tickets-empty">
          <span className="tickets-empty-icon">🎫</span>
          <h3>Bilhetes não gerados</h3>
          <p>Informe as odds dos mercados na seção de Avaliação de Odds para gerar bilhetes combinados automaticamente.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="tickets-panel">
      <div className="tickets-header">
        <h3 className="tickets-title">Bilhetes Gerados</h3>
        <p className="tickets-subtitle">
          {homeTeam} vs {awayTeam} — 4 perfis com probabilidade conjunta real (não p1 × p2)
        </p>
      </div>

      <div className="tickets-grid">
        {tickets.map(ticket => (
          <TicketCard key={ticket.profile} ticket={ticket} />
        ))}
      </div>

      <div className="tickets-disclaimer">
        <strong>📌 Como interpretar:</strong> O EV do bilhete é calculado como P(combinação) × odd_combinada − 1.
        A probabilidade conjunta é derivada diretamente da score matrix, considerando as correlações reais entre os mercados.
        EV positivo não garante retorno — representa apenas valor estatístico esperado no longo prazo.
      </div>
    </div>
  );
}
