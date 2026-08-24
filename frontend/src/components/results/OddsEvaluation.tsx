import React, { useState, useEffect } from 'react';
import { 
  calculateEV, 
  evCategoryLabel, 
  calculateKelly, 
  rankMarkets,
  DEFAULT_BANKROLL_CONFIG
} from '@statistics/index';
import type { AnalysisResult } from '@statistics/index';
import type { RankedMarket } from '@statistics/index';
import api from '../../services/api';
import './OddsEvaluation.css';

interface Props {
  result: AnalysisResult;
  savedAnalysisId?: string;
  onSaved?: () => void;
}

interface Bookmaker {
  id: string;
  name: string;
}

export default function OddsEvaluation({ result, savedAnalysisId, onSaved }: Props) {
  const [bookmakers, setBookmakers] = useState<Bookmaker[]>([]);
  const [selectedBookmakerId, setSelectedBookmakerId] = useState('');
  const [bankroll, setBankroll] = useState(1000);
  const [kellyFraction, setKellyFraction] = useState<'quarter' | 'half' | 'full'>('quarter');
  const [maxStakePercent, setMaxStakePercent] = useState(2);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  
  // Odds input state
  const [oddHome, setOddHome] = useState('2.00');
  const [oddDraw, setOddDraw] = useState('3.20');
  const [oddAway, setOddAway] = useState('3.50');
  const [oddOver, setOddOver] = useState('1.90');
  const [oddUnder, setOddUnder] = useState('1.90');
  const [oddBttsYes, setOddBttsYes] = useState('1.80');
  const [oddBttsNo, setOddBttsNo] = useState('1.95');

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Fetch bookmakers
  useEffect(() => {
    const fetchBookmakers = async () => {
      try {
        const res = await api.get('/bookmakers');
        setBookmakers(res.data);
        if (res.data.length > 0) {
          setSelectedBookmakerId(res.data[0].id);
        }
      } catch (err) {
        console.error('Erro ao carregar casas de apostas:', err);
        const fallback = [
          { id: '1', name: 'Bet365' },
          { id: '2', name: 'Betano' },
          { id: '3', name: 'Betfair' },
          { id: '4', name: 'Pinnacle' }
        ];
        setBookmakers(fallback);
        setSelectedBookmakerId('1');
      }
    };
    fetchBookmakers();
  }, []);

  // Load saved odds if editing
  useEffect(() => {
    if (savedAnalysisId) {
      const fetchSavedOdds = async () => {
        try {
          const res = await api.get(`/analyses/${savedAnalysisId}`);
          const data = res.data;
          if (data.odds && data.odds.length > 0) {
            const findOdd = (market: string, outcome: string) => {
              const item = data.odds.find((o: any) => o.market === market && o.outcome === outcome);
              return item ? item.oddValue.toString() : '';
            };
            const oh = findOdd('1X2', 'HOME');
            const od = findOdd('1X2', 'DRAW');
            const oa = findOdd('1X2', 'AWAY');
            const oo = findOdd('OVER_UNDER_25', 'OVER');
            const ou = findOdd('OVER_UNDER_25', 'UNDER');
            const oby = findOdd('BTTS', 'YES');
            const obn = findOdd('BTTS', 'NO');
            if (oh) setOddHome(oh);
            if (od) setOddDraw(od);
            if (oa) setOddAway(oa);
            if (oo) setOddOver(oo);
            if (ou) setOddUnder(ou);
            if (oby) setOddBttsYes(oby);
            if (obn) setOddBttsNo(obn);
            if (data.odds[0]?.bookmakerId) setSelectedBookmakerId(data.odds[0].bookmakerId);
          }
        } catch (err) {
          console.error('Erro ao carregar odds salvas:', err);
        }
      };
      fetchSavedOdds();
    }
  }, [savedAnalysisId]);

  const parseOdd = (val: string): number => {
    const num = parseFloat(val.replace(',', '.'));
    return isNaN(num) || num <= 1 ? 0 : num;
  };

  // Confidence from result
  const modelConfidence = result.modelConfidence ?? 60;
  const confidenceLabel = result.modelConfidenceLabel ?? 'Moderada';

  const getConfidenceColor = (score: number) => {
    if (score >= 70) return '#22c55e';
    if (score >= 45) return '#f59e0b';
    return '#ef4444';
  };

  const evaluators = [
    {
      marketName: '1X2',
      marketLabel: 'Mandante Vence (1)',
      prob: result.markets.matchResult.homeWin,
      odd: parseOdd(oddHome),
    },
    {
      marketName: '1X2',
      marketLabel: 'Empate (X)',
      prob: result.markets.matchResult.draw,
      odd: parseOdd(oddDraw),
    },
    {
      marketName: '1X2',
      marketLabel: 'Visitante Vence (2)',
      prob: result.markets.matchResult.awayWin,
      odd: parseOdd(oddAway),
    },
    {
      marketName: 'OVER_UNDER_25',
      marketLabel: 'Over 2.5 Gols',
      prob: result.markets.overUnder.find(ou => ou.line === 2.5)?.over || 0,
      odd: parseOdd(oddOver),
    },
    {
      marketName: 'OVER_UNDER_25',
      marketLabel: 'Under 2.5 Gols',
      prob: result.markets.overUnder.find(ou => ou.line === 2.5)?.under || 0,
      odd: parseOdd(oddUnder),
    },
    {
      marketName: 'BTTS',
      marketLabel: 'Ambas Marcam: Sim',
      prob: result.markets.btts.yes,
      odd: parseOdd(oddBttsYes),
    },
    {
      marketName: 'BTTS',
      marketLabel: 'Ambas Marcam: Não',
      prob: result.markets.btts.no,
      odd: parseOdd(oddBttsNo),
    }
  ];

  const marketEvaluations = evaluators
    .filter(e => e.odd > 0)
    .map(e => ({
      marketName: e.marketName,
      marketLabel: e.marketLabel,
      modelProbability: e.prob,
      marketProbability: 1 / e.odd,
      odd: e.odd,
      bookmaker: bookmakers.find(b => b.id === selectedBookmakerId)?.name || 'Casa Selecionada',
      modelConfidence,
    }));

  const rankedMarkets = rankMarkets(marketEvaluations);

  const hasAnyOdds = marketEvaluations.length > 0;
  const hybridActive = result.hybridWeights != null;

  const handleSaveAnalysis = async () => {
    if (saving) return;
    setSaving(true);
    setSaveSuccess(false);
    try {
      const payload = {
        homeTeamName: result.homeTeam,
        awayTeamName: result.awayTeam,
        date: result.matchDate || new Date().toISOString().split('T')[0],
        competition: result.competition || 'Brasileirão Série A',
        stadium: result.stadium || '',
        lambdaHome: result.lambdas.lambdaHome,
        lambdaAway: result.lambdas.lambdaAway,
        homeWinProb: result.markets.matchResult.homeWin,
        drawProb: result.markets.matchResult.draw,
        awayWinProb: result.markets.matchResult.awayWin,
        totalExpected: result.lambdas.expectedTotalGoals,
        odds: evaluators.filter(e => e.odd > 0).map(e => ({
          bookmakerId: selectedBookmakerId,
          market: e.marketName,
          outcome: e.marketLabel.includes('Mandante') ? 'HOME'
                 : e.marketLabel.includes('Visitante') ? 'AWAY'
                 : e.marketLabel.includes('Empate') ? 'DRAW'
                 : e.marketLabel.includes('Over') ? 'OVER'
                 : e.marketLabel.includes('Under') ? 'UNDER'
                 : e.marketLabel.includes('Sim') ? 'YES' : 'NO',
          oddValue: e.odd
        }))
      };

      if (savedAnalysisId) {
        await api.put(`/analyses/${savedAnalysisId}`, payload);
      } else {
        await api.post('/analyses', payload);
      }

      setSaveSuccess(true);
      if (onSaved) onSaved();
    } catch (err) {
      console.error('Erro ao salvar análise:', err);
      alert('Ocorreu um erro ao salvar a análise no banco de dados.');
    } finally {
      setSaving(false);
    }
  };

  const getRiskLabel = (level: string) => {
    switch (level) {
      case 'low': return '🟢 Baixo';
      case 'medium': return '🟡 Médio';
      case 'high': return '🔴 Alto';
      default: return level;
    }
  };

  const getEvBadgeClass = (category: string) => {
    switch (category) {
      case 'STRONG_VALUE': return 'ev-badge-strong';
      case 'MODERATE_VALUE': return 'ev-badge-moderate';
      case 'MARGINAL_VALUE': return 'ev-badge-marginal';
      case 'NEUTRAL': return 'ev-badge-neutral';
      case 'NO_VALUE': return 'ev-badge-none';
      default: return '';
    }
  };

  const confidenceAngle = (modelConfidence / 100) * 180;

  return (
    <div className="odds-evaluation card">
      <div className="card-header">
        <h3 className="card-title">⚖️ Avaliação de Odds &amp; Valor (EV)</h3>
        <p className="card-subtitle">Insira as odds da sua casa de apostas para calcular o valor estatístico e Kelly Criterion</p>
      </div>

      {/* ── Painel de Confiança do Modelo (Fase 3) ─────────────────────────── */}
      <div className="confidence-panel">
        <div className="confidence-gauge-wrapper">
          <div className="confidence-gauge" title={`Confiança do Modelo: ${modelConfidence.toFixed(0)}`}>
            <svg viewBox="0 0 120 70" className="gauge-svg">
              {/* Track */}
              <path d="M 10 65 A 50 50 0 0 1 110 65" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" strokeLinecap="round" />
              {/* Fill */}
              <path
                d="M 10 65 A 50 50 0 0 1 110 65"
                fill="none"
                stroke={getConfidenceColor(modelConfidence)}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${(modelConfidence / 100) * 157} 157`}
              />
              <text x="60" y="58" textAnchor="middle" fill="white" fontSize="18" fontWeight="bold">
                {modelConfidence.toFixed(0)}
              </text>
              <text x="60" y="68" textAnchor="middle" fill="rgba(255,255,255,0.5)" fontSize="7">
                /100
              </text>
            </svg>
          </div>
          <div className="confidence-info">
            <span className="confidence-label" style={{ color: getConfidenceColor(modelConfidence) }}>
              {confidenceLabel}
            </span>
            <p className="confidence-desc">
              Confiança baseada em tamanho de amostra, dados casa/fora e xG disponível.
            </p>
          </div>
        </div>

        <div className="confidence-weights">
          <div className="weight-pill">
            <span>🧠 Modelo</span>
            <strong style={{ color: '#3b82f6' }}>
              {result.hybridWeights ? `${(result.hybridWeights.model * 100).toFixed(0)}%` : '—'}
            </strong>
          </div>
          <div className="weight-divider">×</div>
          <div className="weight-pill">
            <span>📊 Mercado</span>
            <strong style={{ color: '#8b5cf6' }}>
              {result.hybridWeights ? `${(result.hybridWeights.market * 100).toFixed(0)}%` : '—'}
            </strong>
          </div>
          {!hybridActive && (
            <div className="hybrid-hint">
              ↳ Insira as odds abaixo para ativar o modelo híbrido
            </div>
          )}
        </div>

        {/* Dixon-Coles deviation alert */}
        {result.dixonColesDeviation && result.dixonColesDeviation.maxDeviation > 0.02 && (
          <div className="dc-alert">
            <span>🔬</span>
            <span>
              <strong>Dixon-Coles ativo</strong> — Correção de placares baixos aplicada.
              Maior desvio: <strong>{(result.dixonColesDeviation.maxDeviation * 100).toFixed(1)}pp</strong> no placar&nbsp;
              {Math.abs(result.dixonColesDeviation.score00) > Math.abs(result.dixonColesDeviation.score11) ? '0×0' : '1×1'}.
            </span>
          </div>
        )}
      </div>

      {/* ── Config ─────────────────────────────────────────────────────────── */}
      <div className="evaluation-config-grid">
        <div className="input-group">
          <label htmlFor="bookmaker-select">Casa de Apostas</label>
          <select 
            id="bookmaker-select" 
            className="select"
            value={selectedBookmakerId}
            onChange={(e) => setSelectedBookmakerId(e.target.value)}
          >
            {bookmakers.map(b => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>

        <div className="input-group">
          <label htmlFor="bankroll-input">Banca de Teste (R$)</label>
          <input
            id="bankroll-input"
            type="number"
            className="input"
            value={bankroll}
            onChange={(e) => setBankroll(Math.max(10, parseFloat(e.target.value) || 0))}
          />
        </div>

        <div className="input-group">
          <label htmlFor="kelly-fraction-select">Fração Kelly</label>
          <select 
            id="kelly-fraction-select" 
            className="select"
            value={kellyFraction}
            onChange={(e) => setKellyFraction(e.target.value as any)}
          >
            <option value="quarter">1/4 Kelly (Recomendado)</option>
            <option value="half">1/2 Kelly (Moderado)</option>
            <option value="full">Kelly Cheio (Agressivo)</option>
          </select>
        </div>

        <div className="input-group">
          <label htmlFor="max-stake-select">Stake Limite (%)</label>
          <input
            id="max-stake-select"
            type="number"
            className="input"
            step="0.5"
            value={maxStakePercent}
            onChange={(e) => setMaxStakePercent(Math.max(0.1, parseFloat(e.target.value) || 0))}
          />
        </div>
      </div>

      {/* ── Odds Input ─────────────────────────────────────────────────────── */}
      <h4 className="section-subtitle">Disponibilizar Odds do Mercado</h4>
      <div className="odds-inputs-container">
        <div className="market-odds-group">
          <h5>Match Odds (1X2)</h5>
          <div className="odds-row">
            <div className="input-group">
              <label>Mandante (1)</label>
              <input type="text" className="input text-center" value={oddHome} onChange={(e) => setOddHome(e.target.value)} />
            </div>
            <div className="input-group">
              <label>Empate (X)</label>
              <input type="text" className="input text-center" value={oddDraw} onChange={(e) => setOddDraw(e.target.value)} />
            </div>
            <div className="input-group">
              <label>Visitante (2)</label>
              <input type="text" className="input text-center" value={oddAway} onChange={(e) => setOddAway(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="market-odds-group">
          <h5>Total Gols (2.5)</h5>
          <div className="odds-row">
            <div className="input-group">
              <label>Mais de 2.5</label>
              <input type="text" className="input text-center" value={oddOver} onChange={(e) => setOddOver(e.target.value)} />
            </div>
            <div className="input-group">
              <label>Menos de 2.5</label>
              <input type="text" className="input text-center" value={oddUnder} onChange={(e) => setOddUnder(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="market-odds-group">
          <h5>Ambas Marcam (BTTS)</h5>
          <div className="odds-row">
            <div className="input-group">
              <label>Sim</label>
              <input type="text" className="input text-center" value={oddBttsYes} onChange={(e) => setOddBttsYes(e.target.value)} />
            </div>
            <div className="input-group">
              <label>Não</label>
              <input type="text" className="input text-center" value={oddBttsNo} onChange={(e) => setOddBttsNo(e.target.value)} />
            </div>
          </div>
        </div>
      </div>

      {/* ── Ranking Table ──────────────────────────────────────────────────── */}
      {rankedMarkets.length > 0 && (
        <div className="evaluation-results-table-wrapper">
          <h4 className="section-subtitle">Ranqueamento de Mercados por Valor Composto</h4>
          <table className="evaluation-table">
            <thead>
              <tr>
                <th className="text-center">Rank</th>
                <th>Mercado</th>
                <th className="text-center">Prob. Modelo</th>
                <th className="text-center">Incerteza</th>
                <th className="text-center">Odd Justa</th>
                <th className="text-center">Odd Casa</th>
                <th className="text-center">EV Central</th>
                <th className="text-center">EV Pessimista</th>
                <th className="text-center">Categoria</th>
                <th className="text-center">Risco</th>
                <th className="text-center">Stake</th>
              </tr>
            </thead>
            <tbody>
              {rankedMarkets.map((m) => {
                const kelly = calculateKelly(m.probability, m.odd, {
                  bankroll,
                  kellyFraction,
                  maxStakePercent: maxStakePercent / 100
                });
                const isExpanded = expandedRow === m.marketLabel;

                return (
                  <React.Fragment key={m.marketLabel}>
                    <tr
                      className={`${m.evCategory.includes('VALUE') ? 'row-has-value' : ''} ${m.isFalseValue ? 'row-false-value' : ''}`}
                      onClick={() => setExpandedRow(isExpanded ? null : m.marketLabel)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td className="text-center font-bold text-accent">#{m.rank}</td>
                      <td className="font-semibold">
                        {m.marketLabel}
                        {m.isFalseValue && (
                          <span className="false-value-tag" title="Divergência elevada com baixa confiança no modelo">
                            ⚠️ Possível Falso Value
                          </span>
                        )}
                        {m.robustEV.isRobustValue && (
                          <span className="robust-value-tag" title="EV positivo mesmo no cenário pessimista">
                            🛡️ Robusto
                          </span>
                        )}
                      </td>
                      <td className="text-center text-mono">
                        {(m.probability * 100).toFixed(1)}%
                        <div className="divergence-pill" style={{ color: m.divergencePP > 0 ? '#22c55e' : '#ef4444' }}>
                          {m.divergencePP > 0 ? '+' : ''}{m.divergencePP.toFixed(1)}pp
                        </div>
                      </td>
                      <td className="text-center text-mono text-muted">
                        ±{m.uncertaintyBand.halfWidthPP.toFixed(1)}pp
                      </td>
                      <td className="text-center text-mono text-muted">{m.fairOdd.toFixed(2)}</td>
                      <td className="text-center text-mono font-bold">{m.odd.toFixed(2)}</td>
                      <td className={`text-center text-mono font-bold ${m.evPercent >= 0 ? 'text-green' : 'text-red'}`}>
                        {m.evPercent >= 0 ? '+' : ''}{m.evPercent.toFixed(1)}%
                      </td>
                      <td className={`text-center text-mono ${m.robustEV.pessimisticPct >= 0 ? 'text-green' : 'text-red'}`}>
                        {m.robustEV.pessimisticPct >= 0 ? '+' : ''}{m.robustEV.pessimisticPct.toFixed(1)}%
                      </td>
                      <td className="text-center">
                        <span className={`ev-badge ${getEvBadgeClass(m.evCategory)}`}>
                          {evCategoryLabel(m.evCategory)}
                        </span>
                      </td>
                      <td className="text-center">{getRiskLabel(m.riskLevel)}</td>
                      <td className="text-center text-mono font-bold text-green">
                        {kelly.hasEdge ? `R$ ${kelly.cappedStake.toFixed(2)}` : 'R$ 0,00'}
                        {kelly.hasEdge && kelly.cappedStake < kelly.suggestedStake && (
                          <span className="max-stake-indicator" title="Stake limitada pelo máximo configurado"> (Max)</span>
                        )}
                      </td>
                    </tr>

                    {/* Linha expandida com EV robusto e explicação */}
                    {isExpanded && (
                      <tr className="expanded-row">
                        <td colSpan={11}>
                          <div className="expanded-content">
                            <div className="robust-ev-grid">
                              <div className="rev-item">
                                <span className="rev-label">📉 Pessimista</span>
                                <span className={`rev-value ${m.robustEV.pessimisticPct >= 0 ? 'text-green' : 'text-red'}`}>
                                  {m.robustEV.pessimisticPct >= 0 ? '+' : ''}{m.robustEV.pessimisticPct.toFixed(1)}%
                                </span>
                                <span className="rev-prob">p = {(m.uncertaintyBand.lower * 100).toFixed(1)}%</span>
                              </div>
                              <div className="rev-item rev-central">
                                <span className="rev-label">🎯 Central</span>
                                <span className={`rev-value ${m.robustEV.centralPct >= 0 ? 'text-green' : 'text-red'}`}>
                                  {m.robustEV.centralPct >= 0 ? '+' : ''}{m.robustEV.centralPct.toFixed(1)}%
                                </span>
                                <span className="rev-prob">p = {(m.uncertaintyBand.central * 100).toFixed(1)}%</span>
                              </div>
                              <div className="rev-item">
                                <span className="rev-label">📈 Otimista</span>
                                <span className="rev-value text-green">
                                  +{m.robustEV.optimisticPct.toFixed(1)}%
                                </span>
                                <span className="rev-prob">p = {(m.uncertaintyBand.upper * 100).toFixed(1)}%</span>
                              </div>
                            </div>
                            <div className="explanation-box">
                              <p className="explanation-text">{m.explanation}</p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
          <p className="table-hint">💡 Clique em uma linha para ver EV Robusto e explicação detalhada</p>
        </div>
      )}

      {/* ── Save Action ────────────────────────────────────────────────────── */}
      <div className="evaluation-save-box">
        {saveSuccess ? (
          <div className="save-success-banner">
            <span>🎉 Análise salva com sucesso no banco de dados!</span>
          </div>
        ) : (
          <button 
            className="btn btn-success btn-lg btn-save-analysis" 
            onClick={handleSaveAnalysis}
            disabled={saving}
          >
            {saving ? 'Gravando dados...' : '💾 Salvar Análise no Banco de Dados'}
          </button>
        )}
      </div>
    </div>
  );
}
