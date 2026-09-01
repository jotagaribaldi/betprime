// ============================================================
// BetPrime — Correlação entre Mercados
// Calcula probabilidades conjuntas e coeficiente φ (phi)
// a partir da score matrix.
// firststeps.md — seção 23
// ============================================================

import type { ScoreMatrix } from '../types.js';

/** Par de mercados e sua correlação */
export interface MarketCorrelation {
  /** Nome do mercado A */
  marketA: string;
  /** Nome do mercado B */
  marketB: string;
  /** P(A ∩ B) — probabilidade conjunta */
  jointProbability: number;
  /** P(A) */
  probA: number;
  /** P(B) */
  probB: number;
  /** Coeficiente de correlação de Matthews φ */
  phi: number;
  /** Classificação da correlação */
  strength: 'forte_positiva' | 'moderada_positiva' | 'neutra' | 'moderada_negativa' | 'forte_negativa';
  /** Descrição em PT-BR */
  description: string;
}

/** Predicado que classifica um placar (h, a) */
type ScorePredicate = (homeGoals: number, awayGoals: number) => boolean;

/**
 * Calcula P(A) a partir de um predicado e da score matrix.
 */
function calcProb(matrix: ScoreMatrix, pred: ScorePredicate): number {
  let p = 0;
  for (let h = 0; h < matrix.length; h++) {
    for (let a = 0; a < (matrix[h]?.length ?? 0); a++) {
      if (pred(h, a)) p += matrix[h]![a]!;
    }
  }
  return p;
}

/**
 * Calcula P(A ∩ B) — probabilidade conjunta de dois eventos.
 */
function calcJoint(
  matrix: ScoreMatrix,
  predA: ScorePredicate,
  predB: ScorePredicate
): number {
  let p = 0;
  for (let h = 0; h < matrix.length; h++) {
    for (let a = 0; a < (matrix[h]?.length ?? 0); a++) {
      if (predA(h, a) && predB(h, a)) p += matrix[h]![a]!;
    }
  }
  return p;
}

/**
 * Calcula o coeficiente φ (phi) de correlação de Matthews
 * para dois eventos binários A e B, a partir da score matrix.
 *
 * φ = (P(A∩B) − P(A)×P(B)) / sqrt(P(A)×P(A̅)×P(B)×P(B̅))
 */
function calcPhi(pA: number, pB: number, pAandB: number): number {
  const pAbar = 1 - pA;
  const pBbar = 1 - pB;
  const denom = Math.sqrt(pA * pAbar * pB * pBbar);
  if (denom < 1e-10) return 0;
  return (pAandB - pA * pB) / denom;
}

function classifyPhi(phi: number): MarketCorrelation['strength'] {
  if (phi >= 0.3) return 'forte_positiva';
  if (phi >= 0.1) return 'moderada_positiva';
  if (phi <= -0.3) return 'forte_negativa';
  if (phi <= -0.1) return 'moderada_negativa';
  return 'neutra';
}

function describeCorrelation(
  marketA: string,
  marketB: string,
  phi: number,
  strength: MarketCorrelation['strength']
): string {
  const phiPct = (phi * 100).toFixed(0);
  switch (strength) {
    case 'forte_positiva':
      return `${marketA} e ${marketB} são fortemente correlacionados (φ=${phiPct}%). Ocorrem juntos com frequência elevada.`;
    case 'moderada_positiva':
      return `${marketA} e ${marketB} têm correlação positiva moderada (φ=${phiPct}%).`;
    case 'forte_negativa':
      return `${marketA} e ${marketB} são praticamente excludentes (φ=${phiPct}%). Raramente ocorrem juntos.`;
    case 'moderada_negativa':
      return `${marketA} e ${marketB} têm correlação negativa moderada (φ=${phiPct}%).`;
    default:
      return `${marketA} e ${marketB} são praticamente independentes (φ=${phiPct}%).`;
  }
}

// ── Predicados de mercado ────────────────────────────────────────────────────

const PREDICATES: Record<string, ScorePredicate> = {
  'homeWin':   (h, a) => h > a,
  'draw':      (h, a) => h === a,
  'awayWin':   (h, a) => a > h,
  'homeOrDraw':(h, a) => h >= a,
  'awayOrDraw':(h, a) => a >= h,
  'homeOrAway':(h, a) => h !== a,
  'over05':    (h, a) => h + a > 0.5,
  'over15':    (h, a) => h + a > 1.5,
  'over25':    (h, a) => h + a > 2.5,
  'over35':    (h, a) => h + a > 3.5,
  'over45':    (h, a) => h + a > 4.5,
  'under15':   (h, a) => h + a < 1.5,
  'under25':   (h, a) => h + a < 2.5,
  'under35':   (h, a) => h + a < 3.5,
  'bttsYes':   (h, a) => h >= 1 && a >= 1,
  'bttsNo':    (h, a) => h === 0 || a === 0,
};

const LABELS: Record<string, string> = {
  'homeWin':   'Vitória Mandante',
  'draw':      'Empate',
  'awayWin':   'Vitória Visitante',
  'homeOrDraw':'Mandante ou Empate (1X)',
  'awayOrDraw':'Visitante ou Empate (X2)',
  'homeOrAway':'Mandante ou Visitante (12)',
  'over05':    'Over 0.5',
  'over15':    'Over 1.5',
  'over25':    'Over 2.5',
  'over35':    'Over 3.5',
  'over45':    'Over 4.5',
  'under15':   'Under 1.5',
  'under25':   'Under 2.5',
  'under35':   'Under 3.5',
  'bttsYes':   'BTTS Sim',
  'bttsNo':    'BTTS Não',
};

/**
 * Calcula a correlação entre dois mercados nomeados.
 */
export function calculateMarketCorrelation(
  matrix: ScoreMatrix,
  keyA: keyof typeof PREDICATES,
  keyB: keyof typeof PREDICATES
): MarketCorrelation {
  const predA = PREDICATES[keyA]!;
  const predB = PREDICATES[keyB]!;

  const pA = calcProb(matrix, predA);
  const pB = calcProb(matrix, predB);
  const pAandB = calcJoint(matrix, predA, predB);
  const phi = calcPhi(pA, pB, pAandB);
  const strength = classifyPhi(phi);

  return {
    marketA: LABELS[keyA] ?? keyA,
    marketB: LABELS[keyB] ?? keyB,
    jointProbability: pAandB,
    probA: pA,
    probB: pB,
    phi,
    strength,
    description: describeCorrelation(LABELS[keyA] ?? keyA, LABELS[keyB] ?? keyB, phi, strength),
  };
}

/** Pares de mercados com correlação analítica relevante */
const RELEVANT_PAIRS: [keyof typeof PREDICATES, keyof typeof PREDICATES][] = [
  ['over25',   'bttsYes'],
  ['over15',   'bttsYes'],
  ['homeWin',  'over15'],
  ['homeWin',  'over25'],
  ['awayWin',  'over15'],
  ['awayWin',  'over25'],
  ['draw',     'under25'],
  ['draw',     'bttsYes'],
  ['bttsYes',  'over35'],
  ['under25',  'bttsNo'],
  ['homeWin',  'awayWin'],   // must be negative (exclusive)
  ['over25',   'under25'],   // must be -1 (exclusive)
];

/**
 * Calcula as correlações para todos os pares relevantes.
 */
export function calculateAllCorrelations(matrix: ScoreMatrix): MarketCorrelation[] {
  return RELEVANT_PAIRS.map(([a, b]) => calculateMarketCorrelation(matrix, a, b));
}

/**
 * Calcula a probabilidade conjunta de dois mercados (para bilhetes combinados).
 * Mais preciso que p1 × p2 pois usa a distribuição conjunta real.
 */
export function jointProbability(
  matrix: ScoreMatrix,
  keyA: keyof typeof PREDICATES,
  keyB: keyof typeof PREDICATES
): number {
  const predA = PREDICATES[keyA];
  const predB = PREDICATES[keyB];
  if (!predA || !predB) return 0;
  return calcJoint(matrix, predA, predB);
}

export { PREDICATES, LABELS };
