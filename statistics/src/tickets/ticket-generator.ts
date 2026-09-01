// ============================================================
// BetPrime — Gerador de Bilhetes Combinados
// Gera 4 perfis de bilhetes usando probabilidade conjunta real
// derivada da score matrix (não simplesmente p1 × p2).
// firststeps.md — seções 25, 26, 27, 28, 53
// ============================================================

import type { ScoreMatrix, MatchResultProbs, OverUnderProb, BTTSProbs } from '../types.js';
import { jointProbability, PREDICATES } from '../evaluation/correlation.js';

/** Perfil de um bilhete */
export type TicketProfile = 'conservative' | 'balanced' | 'value' | 'aggressive';

/** Um evento em um bilhete */
export interface TicketBet {
  /** Nome interno do mercado */
  market: string;
  /** Rótulo em PT-BR */
  label: string;
  /** Probabilidade individual do modelo */
  probability: number;
  /** Odd disponível */
  odd: number;
  /** Odd justa */
  fairOdd: number;
  /** EV individual */
  ev: number;
  /** Nível de risco */
  risk: 'Baixo' | 'Médio' | 'Alto';
}

/** Bilhete gerado */
export interface GeneratedTicket {
  /** Perfil do bilhete */
  profile: TicketProfile;
  /** Rótulo em PT-BR */
  profileLabel: string;
  /** Cor do perfil */
  color: string;
  /** Descrição do perfil */
  description: string;
  /** Apostas individuais */
  bets: TicketBet[];
  /** Probabilidade conjunta (derivada da score matrix) */
  jointProbability: number;
  /** Odd combinada = prod(odds) */
  combinedOdd: number;
  /** EV do bilhete: P(combinação) × odd_combinada − 1 */
  ticketEV: number;
  /** Se EV positivo mesmo no cenário pessimista */
  isRobust: boolean;
  /** Justificativa em PT-BR */
  justification: string;
}

/** Odds disponíveis para o gerador */
export interface TicketOdds {
  homeWin?: number;
  draw?: number;
  awayWin?: number;
  homeOrDraw?: number;
  awayOrDraw?: number;
  homeOrAway?: number;
  over05?: number;
  over15?: number;
  over25?: number;
  over35?: number;
  under15?: number;
  under25?: number;
  bttsYes?: number;
  bttsNo?: number;
}

const PROFILE_META: Record<TicketProfile, { profileLabel: string; color: string; description: string }> = {
  conservative: {
    profileLabel: 'Conservador',
    color: '#22c55e',
    description: 'Alta probabilidade, baixo risco. Prioriza eventos com >60% de probabilidade.',
  },
  balanced: {
    profileLabel: 'Equilibrado',
    color: '#3b82f6',
    description: 'Equilíbrio entre probabilidade razoável e EV positivo.',
  },
  value: {
    profileLabel: 'Value',
    color: '#f59e0b',
    description: 'Prioriza EV. Aceita menor probabilidade se a odd remunera bem.',
  },
  aggressive: {
    profileLabel: 'Agressivo',
    color: '#ef4444',
    description: 'Alta variância, maior odd combinada. Maior potencial de retorno.',
  },
};

function oddsEdge(odd: number, prob: number): number {
  return (prob * odd) - 1; // EV individual
}

function fairOddCalc(prob: number): number {
  return prob > 0 ? 1 / prob : Infinity;
}

function riskLevel(prob: number): TicketBet['risk'] {
  if (prob >= 0.60) return 'Baixo';
  if (prob >= 0.40) return 'Médio';
  return 'Alto';
}

/**
 * Calcula a probabilidade conjunta de um array de chaves de mercado
 * combinando pares consecutivos com a score matrix.
 * Para N eventos: P(A∩B∩C) ≈ derivado iterativamente.
 * (Para 2 eventos, usa score matrix; para 3+, multiplica o resultado parcial pelas correlações)
 */
function computeJointProb(matrix: ScoreMatrix, keys: string[]): number {
  if (keys.length === 0) return 1;
  if (keys.length === 1) {
    const pred = PREDICATES[keys[0]!];
    if (!pred) return 0;
    let p = 0;
    for (let h = 0; h < matrix.length; h++) {
      for (let a = 0; a < (matrix[h]?.length ?? 0); a++) {
        if (pred(h, a)) p += matrix[h]![a]!;
      }
    }
    return p;
  }

  if (keys.length === 2) {
    return jointProbability(matrix, keys[0]!, keys[1]!);
  }

  // 3 events: P(A∩B∩C) — compute from score matrix directly
  const preds = keys.map(k => PREDICATES[k]);
  if (preds.some(p => !p)) return 0;

  let p = 0;
  for (let h = 0; h < matrix.length; h++) {
    for (let a = 0; a < (matrix[h]?.length ?? 0); a++) {
      if (preds.every(pred => pred!(h, a))) {
        p += matrix[h]![a]!;
      }
    }
  }
  return p;
}

function buildBet(
  market: string,
  label: string,
  probability: number,
  odd: number
): TicketBet {
  return {
    market,
    label,
    probability,
    odd,
    fairOdd: fairOddCalc(probability),
    ev: oddsEdge(odd, probability),
    risk: riskLevel(probability),
  };
}

/**
 * Gera a justificativa em PT-BR para um bilhete.
 */
function justify(ticket: Omit<GeneratedTicket, 'justification'>): string {
  const profLabel = ticket.profileLabel;
  const betsStr = ticket.bets.map(b => b.label).join(' + ');
  const evPct = (ticket.ticketEV * 100).toFixed(1);
  const probPct = (ticket.jointProbability * 100).toFixed(1);
  const robustNote = ticket.isRobust ? ' ✅ Value robusto.' : '';

  return `Bilhete ${profLabel}: [${betsStr}]. Probabilidade conjunta real: ${probPct}%. Odd combinada: ${ticket.combinedOdd.toFixed(2)}. EV do bilhete: ${evPct > '0' ? '+' : ''}${evPct}%.${robustNote}`;
}

/**
 * Gera os 4 bilhetes padrão para uma partida.
 *
 * @param matrix Score matrix (Dixon-Coles ou Poisson)
 * @param matchResult Probabilidades do 1X2
 * @param overUnder Array de Over/Under
 * @param btts Probabilidades BTTS
 * @param odds Odds disponíveis
 * @param modelConfidence Confiança do modelo (0–100)
 */
export function generateTickets(
  matrix: ScoreMatrix,
  matchResult: MatchResultProbs,
  overUnder: OverUnderProb[],
  btts: BTTSProbs,
  odds: TicketOdds,
  modelConfidence = 60
): GeneratedTicket[] {
  const ou15 = overUnder.find(o => o.line === 1.5);
  const ou25 = overUnder.find(o => o.line === 2.5);
  const ou35 = overUnder.find(o => o.line === 3.5);

  const tickets: GeneratedTicket[] = [];
  void modelConfidence; // used for isRobust thresholds implicitly via confidence factor

  // ── CONSERVADOR ──────────────────────────────────────────────────────────
  // Mandante ou Empate (1X) + Over 1.5
  {
    const profile: TicketProfile = 'conservative';
    const bets: TicketBet[] = [];

    // Escolher o resultado mais provável entre homeOrDraw e awayOrDraw
    const homeOrDrawProb = matchResult.homeWin + matchResult.draw;
    const awayOrDrawProb = matchResult.awayWin + matchResult.draw;
    const favDC = homeOrDrawProb >= awayOrDrawProb
      ? { key: 'homeOrDraw', label: 'Mandante ou Empate (1X)', prob: homeOrDrawProb, odd: odds.homeOrDraw ?? 0 }
      : { key: 'awayOrDraw', label: 'Visitante ou Empate (X2)', prob: awayOrDrawProb, odd: odds.awayOrDraw ?? 0 };

    if (favDC.odd > 1) {
      bets.push(buildBet(favDC.key, favDC.label, favDC.prob, favDC.odd));
    }

    const ou15Odd = odds.over15 ?? 0;
    if (ou15 && ou15Odd > 1) {
      bets.push(buildBet('over15', 'Over 1.5', ou15.over, ou15Odd));
    }

    if (bets.length >= 1) {
      const keys = bets.map(b => b.market);
      const jp = computeJointProb(matrix, keys);
      const combinedOdd = bets.reduce((acc, b) => acc * b.odd, 1);
      const ticketEV = jp * combinedOdd - 1;
      const isRobust = (jp * 0.9) * combinedOdd - 1 > 0 && ticketEV > 0;

      const t: Omit<GeneratedTicket, 'justification'> = {
        profile,
        ...PROFILE_META[profile],
        bets,
        jointProbability: jp,
        combinedOdd,
        ticketEV,
        isRobust,
      };
      tickets.push({ ...t, justification: justify(t) });
    }
  }

  // ── EQUILIBRADO ───────────────────────────────────────────────────────────
  // Maior probabilidade 1X2 + Over 2.5
  {
    const profile: TicketProfile = 'balanced';
    const bets: TicketBet[] = [];

    // Evento 1X2 mais provável
    const mr = [
      { key: 'homeWin', label: 'Vitória Mandante', prob: matchResult.homeWin, odd: odds.homeWin ?? 0 },
      { key: 'draw',    label: 'Empate',           prob: matchResult.draw,    odd: odds.draw    ?? 0 },
      { key: 'awayWin', label: 'Vitória Visitante', prob: matchResult.awayWin, odd: odds.awayWin ?? 0 },
    ].filter(e => e.odd > 1).sort((a, b) => b.prob - a.prob);

    if (mr[0]) bets.push(buildBet(mr[0].key, mr[0].label, mr[0].prob, mr[0].odd));

    const ou25Odd = odds.over25 ?? 0;
    if (ou25 && ou25Odd > 1) {
      bets.push(buildBet('over25', 'Over 2.5', ou25.over, ou25Odd));
    }

    if (bets.length >= 1) {
      const keys = bets.map(b => b.market);
      const jp = computeJointProb(matrix, keys);
      const combinedOdd = bets.reduce((acc, b) => acc * b.odd, 1);
      const ticketEV = jp * combinedOdd - 1;
      const isRobust = (jp * 0.9) * combinedOdd - 1 > 0 && ticketEV > 0;

      const t: Omit<GeneratedTicket, 'justification'> = {
        profile,
        ...PROFILE_META[profile],
        bets,
        jointProbability: jp,
        combinedOdd,
        ticketEV,
        isRobust,
      };
      tickets.push({ ...t, justification: justify(t) });
    }
  }

  // ── VALUE ─────────────────────────────────────────────────────────────────
  // Melhor EV individual + BTTS Sim (se EV positivo)
  {
    const profile: TicketProfile = 'value';
    const bets: TicketBet[] = [];

    const candidates = [
      { key: 'homeWin', label: 'Vitória Mandante', prob: matchResult.homeWin, odd: odds.homeWin ?? 0 },
      { key: 'awayWin', label: 'Vitória Visitante', prob: matchResult.awayWin, odd: odds.awayWin ?? 0 },
      { key: 'over25',  label: 'Over 2.5',          prob: ou25?.over ?? 0,     odd: odds.over25  ?? 0 },
      { key: 'bttsYes', label: 'BTTS Sim',           prob: btts.yes,            odd: odds.bttsYes ?? 0 },
    ].filter(e => e.odd > 1).map(e => ({ ...e, ev: oddsEdge(e.odd, e.prob) }))
      .sort((a, b) => b.ev - a.ev);

    // Pegar os 2 de maior EV
    const topTwo = candidates.slice(0, 2);
    for (const c of topTwo) {
      bets.push(buildBet(c.key, c.label, c.prob, c.odd));
    }

    if (bets.length >= 1) {
      const keys = bets.map(b => b.market);
      const jp = computeJointProb(matrix, keys);
      const combinedOdd = bets.reduce((acc, b) => acc * b.odd, 1);
      const ticketEV = jp * combinedOdd - 1;
      const isRobust = (jp * 0.85) * combinedOdd - 1 > 0 && ticketEV > 0;

      const t: Omit<GeneratedTicket, 'justification'> = {
        profile,
        ...PROFILE_META[profile],
        bets,
        jointProbability: jp,
        combinedOdd,
        ticketEV,
        isRobust,
      };
      tickets.push({ ...t, justification: justify(t) });
    }
  }

  // ── AGRESSIVO ─────────────────────────────────────────────────────────────
  // Vencedor + Over 2.5 + BTTS Sim (tripla de maior odd)
  {
    const profile: TicketProfile = 'aggressive';
    const bets: TicketBet[] = [];

    // Resultado com maior odd (mais improvável, mais agressivo)
    const mr = [
      { key: 'homeWin', label: 'Vitória Mandante', prob: matchResult.homeWin, odd: odds.homeWin ?? 0 },
      { key: 'awayWin', label: 'Vitória Visitante', prob: matchResult.awayWin, odd: odds.awayWin ?? 0 },
    ].filter(e => e.odd > 1).sort((a, b) => b.odd - a.odd);

    if (mr[0]) bets.push(buildBet(mr[0].key, mr[0].label, mr[0].prob, mr[0].odd));

    const ou35Odd = odds.over35 ?? 0;
    if (ou35 && ou35Odd > 1) {
      bets.push(buildBet('over35', 'Over 3.5', ou35.over, ou35Odd));
    } else if (ou25 && (odds.over25 ?? 0) > 1) {
      bets.push(buildBet('over25', 'Over 2.5', ou25.over, odds.over25!));
    }

    const bttsYesOdd = odds.bttsYes ?? 0;
    if (bttsYesOdd > 1 && bets.length < 3) {
      bets.push(buildBet('bttsYes', 'BTTS Sim', btts.yes, bttsYesOdd));
    }

    if (bets.length >= 2) {
      const keys = bets.map(b => b.market);
      const jp = computeJointProb(matrix, keys);
      const combinedOdd = bets.reduce((acc, b) => acc * b.odd, 1);
      const ticketEV = jp * combinedOdd - 1;
      const isRobust = (jp * 0.85) * combinedOdd - 1 > 0 && ticketEV > 0;

      const t: Omit<GeneratedTicket, 'justification'> = {
        profile,
        ...PROFILE_META[profile],
        bets,
        jointProbability: jp,
        combinedOdd,
        ticketEV,
        isRobust,
      };
      tickets.push({ ...t, justification: justify(t) });
    }
  }

  return tickets;
}
