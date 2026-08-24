// ============================================================
// BetPrime — Types & Interfaces
// Motor de Decisão Estatística para Mercados de Futebol
// ============================================================

/** Dados de um jogo individual no histórico */
export interface GameRecord {
  /** Adversário enfrentado */
  opponent: string;
  /** Gols marcados pela equipe */
  goalsScored: number;
  /** Gols sofridos pela equipe */
  goalsConceded: number;
  /** Se a equipe jogou em casa */
  isHome: boolean;
  /** Nome da competição */
  competition: string;
  /** Data do jogo (ISO string) */
  date: string;
  /** Rating/Elo do adversário (opcional) */
  opponentRating?: number;
  /** xG da equipe neste jogo (opcional) */
  xg?: number;
  /** xGA da equipe neste jogo (opcional) */
  xga?: number;
}

/** Dados de um confronto direto (H2H) */
export interface H2HRecord {
  /** Placar do mandante */
  homeGoals: number;
  /** Placar do visitante */
  awayGoals: number;
  /** Quem foi o mandante neste jogo */
  homeTeam: string;
  /** Competição */
  competition: string;
  /** Data (ISO string) */
  date: string;
}

/** Classificação de impacto de ausência */
export type AbsenceImpact = 'low' | 'medium' | 'high' | 'very_high';

/** Motivo da ausência */
export type AbsenceReason = 'injury' | 'suspension' | 'rested' | 'doubt';

/** Dados de um jogador ausente */
export interface Absence {
  /** Nome do jogador */
  playerName: string;
  /** Posição do jogador */
  position: 'goalkeeper' | 'defender' | 'midfielder' | 'forward';
  /** Motivo da ausência */
  reason: AbsenceReason;
  /** Impacto estimado */
  impact: AbsenceImpact;
}

/** Dados completos de uma equipe para análise */
export interface TeamData {
  /** Nome da equipe */
  name: string;
  /** Histórico de jogos recentes */
  recentGames: GameRecord[];
  /** Ausências/desfalques */
  absences: Absence[];
  /** Rating/Elo da equipe (opcional) */
  rating?: number;
}

/** Dados de confrontos diretos */
export interface H2HData {
  /** Lista de confrontos */
  matches: H2HRecord[];
  /** Nome da equipe que é mandante na partida atual */
  currentHomeTeam: string;
}

/** Configuração da análise */
export interface AnalysisConfig {
  /** Número de jogos a considerar (5, 10, 15, 20, 30) */
  gamesCount: 5 | 10 | 15 | 20 | 30;
  /** Fator de decaimento temporal (0.0-1.0, default 0.92) */
  decayFactor: number;
  /** Peso dos confrontos diretos (0.0-1.0, default 0.15) */
  h2hWeight: number;
  /** Média de gols da liga por equipe por jogo (default 1.35) */
  leagueAvgGoals: number;
  /** Fator de vantagem de mando de campo (default 1.15) */
  homeAdvantage: number;
  /** Máximo de gols na matriz de placares (default 8) */
  maxGoals: number;
  /** Modo da análise */
  mode: 'basic' | 'advanced';
  /** Usar xG quando disponível (modo avançado) */
  useXg: boolean;
  /** Impactos de desfalques por classificação */
  absenceImpacts: Record<AbsenceImpact, number>;
}

/** Resultado do cálculo dos lambdas */
export interface LambdaResult {
  /** Lambda (gols esperados) do mandante */
  lambdaHome: number;
  /** Lambda (gols esperados) do visitante */
  lambdaAway: number;
  /** Total de gols esperados */
  expectedTotalGoals: number;
  /** Detalhamento dos componentes do cálculo */
  breakdown: LambdaBreakdown;
}

/** Detalhamento do cálculo dos lambdas */
export interface LambdaBreakdown {
  /** Força de ataque do mandante */
  homeAttack: number;
  /** Força de defesa do mandante */
  homeDefense: number;
  /** Força de ataque do visitante */
  awayAttack: number;
  /** Força de defesa do visitante */
  awayDefense: number;
  /** Média de gols calculada do mandante em casa */
  homeAvgGoalsScored: number;
  /** Média de gols sofridos do mandante em casa */
  homeAvgGoalsConceded: number;
  /** Média de gols do visitante fora */
  awayAvgGoalsScored: number;
  /** Média de gols sofridos do visitante fora */
  awayAvgGoalsConceded: number;
  /** Ajuste por H2H aplicado */
  h2hAdjustment: { home: number; away: number };
  /** Ajuste por desfalques aplicado */
  absenceAdjustment: { home: number; away: number };
  /** Ajuste por força dos adversários */
  sosAdjustment: { home: number; away: number };
}

/** Matriz de probabilidades de placares (ex: 9x9) */
export type ScoreMatrix = number[][];

/** Probabilidades do mercado 1X2 */
export interface MatchResultProbs {
  homeWin: number;
  draw: number;
  awayWin: number;
}

/** Probabilidades de Dupla Chance */
export interface DoubleChanceProbs {
  homeOrDraw: number;   // 1X
  awayOrDraw: number;   // X2
  homeOrAway: number;   // 12
}

/** Probabilidade de Over/Under para uma linha específica */
export interface OverUnderProb {
  line: number;
  over: number;
  under: number;
}

/** Probabilidades de BTTS */
export interface BTTSProbs {
  yes: number;
  no: number;
}

/** Probabilidade de um placar exato */
export interface ExactScoreProb {
  homeGoals: number;
  awayGoals: number;
  probability: number;
}

/** Distribuição do total de gols */
export interface GoalsDistribution {
  /** P(total = k) para k = 0, 1, 2, ..., maxGoals */
  distribution: number[];
  /** P(total >= maxGoals+1) — catch-all */
  sixPlus: number;
}

/** Todas as probabilidades de mercado calculadas */
export interface MarketProbabilities {
  matchResult: MatchResultProbs;
  doubleChance: DoubleChanceProbs;
  overUnder: OverUnderProb[];
  btts: BTTSProbs;
  exactScores: ExactScoreProb[];
  goalsDistribution: GoalsDistribution;
}

/** Resultado completo de uma análise */
export interface AnalysisResult {
  /** Identificador da análise */
  id: string;
  /** Nome do mandante */
  homeTeam: string;
  /** Nome do visitante */
  awayTeam: string;
  /** Data da partida */
  matchDate: string;
  /** Competição */
  competition: string;
  /** Estádio */
  stadium: string;
  /** Lambdas calculados */
  lambdas: LambdaResult;
  /** Matriz de placares (Poisson puro) */
  scoreMatrix: ScoreMatrix;
  /** Matriz de placares corrigida por Dixon-Coles (opcional) */
  dcScoreMatrix?: ScoreMatrix;
  /** Probabilidades de todos os mercados (Poisson) */
  markets: MarketProbabilities;
  /** Configuração usada */
  config: AnalysisConfig;
  /** Timestamp da geração */
  createdAt: string;

  // ── Fase 3: Modelo Híbrido, Confiança & Incerteza ────────────────────────────

  /** Score de confiança do modelo (0–100) baseado na qualidade dos dados */
  modelConfidence?: number;
  /** Label de confiança ('Muito Alta' | 'Alta' | 'Moderada' | 'Baixa' | 'Muito Baixa') */
  modelConfidenceLabel?: string;
  /** Pesos usados no modelo híbrido */
  hybridWeights?: {
    model: number;
    market: number;
  };
  /** Odds de mercado que foram usadas para o modelo híbrido (se informadas) */
  marketOddsUsed?: {
    home?: number;
    draw?: number;
    away?: number;
    over25?: number;
    under25?: number;
    bttsYes?: number;
    bttsNo?: number;
  };
  /** Desvio do Dixon-Coles em relação ao Poisson para placares baixos */
  dixonColesDeviation?: {
    score00: number;
    score10: number;
    score01: number;
    score11: number;
    maxDeviation: number;
  };
}

/** Configuração padrão */
export const DEFAULT_CONFIG: AnalysisConfig = {
  gamesCount: 10,
  decayFactor: 0.92,
  h2hWeight: 0.15,
  leagueAvgGoals: 1.35,
  homeAdvantage: 1.15,
  maxGoals: 8,
  mode: 'basic',
  useXg: false,
  absenceImpacts: {
    low: 0.02,
    medium: 0.05,
    high: 0.10,
    very_high: 0.15,
  },
};
