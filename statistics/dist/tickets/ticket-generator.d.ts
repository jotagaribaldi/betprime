import type { ScoreMatrix, MatchResultProbs, OverUnderProb, BTTSProbs } from '../types.js';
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
export declare function generateTickets(matrix: ScoreMatrix, matchResult: MatchResultProbs, overUnder: OverUnderProb[], btts: BTTSProbs, odds: TicketOdds, modelConfidence?: number): GeneratedTicket[];
//# sourceMappingURL=ticket-generator.d.ts.map