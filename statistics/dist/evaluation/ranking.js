// ============================================================
// BetPrime — Ranking e VALUE SCORE
// Ranqueamento final dos mercados com score composto
// Fase 3: Explicações, Falso Value, EV Robusto, Incerteza
// ============================================================
import { calculateRobustEV, calculateUncertaintyBand, detectFalseValue } from './uncertainty.js';
export const DEFAULT_SCORE_WEIGHTS = {
    ev: 0.40,
    confidence: 0.20,
    robustness: 0.15,
    dataQuality: 0.10,
    consensus: 0.10,
    risk: 0.05,
};
/**
 * Calcula o VALUE SCORE composto para um mercado.
 *
 * SCORE = 40% EV + 20% confiança + 15% robustez
 *       + 10% qualidade dados + 10% vantagem consenso + 5% risco
 *
 * Escala: 0-100
 */
export function calculateValueScore(eval_, weights = DEFAULT_SCORE_WEIGHTS) {
    const ev = (eval_.modelProbability * eval_.odd) - 1;
    const valueEdge = eval_.modelProbability - eval_.marketProbability;
    // Componente EV (normalizado 0-100, cap em 20% EV)
    const evScore = Math.min(Math.max(ev * 100 / 20, 0), 1) * 100;
    // Componente Confiança (baseado em confiança do modelo)
    const confidenceScore = eval_.modelConfidence ?? 60;
    // Componente Robustez (baseado em divergência modelo/mercado)
    const divergence = Math.abs(eval_.modelProbability - eval_.marketProbability);
    const robustnessScore = Math.max(0, 100 - divergence * 500);
    // Componente Qualidade dos Dados (baseado em tamanho da amostra)
    const sampleSize = eval_.sampleSize ?? 10;
    const dataQualityScore = Math.min(sampleSize / 30, 1) * 100;
    // Componente Consenso
    const consensusScore = valueEdge > 0 ? Math.min(valueEdge * 1000, 100) : 0;
    // Componente Risco
    const riskScore = Math.min(eval_.modelProbability * 100, 100);
    const totalScore = weights.ev * evScore +
        weights.confidence * confidenceScore +
        weights.robustness * robustnessScore +
        weights.dataQuality * dataQualityScore +
        weights.consensus * consensusScore +
        weights.risk * riskScore;
    return Math.max(0, Math.min(100, totalScore));
}
/**
 * Determina o nível de risco de um mercado.
 */
export function assessRisk(probability) {
    if (probability >= 0.55)
        return 'low';
    if (probability >= 0.35)
        return 'medium';
    return 'high';
}
/**
 * Gera explicação em linguagem natural para um mercado ranqueado.
 */
function generateExplanation(market) {
    const prob = market.probability;
    const modelProb = market.modelProbability;
    const marketProb = market.marketProbability;
    const divPP = market.divergencePP;
    const odd = market.odd;
    const fairOdd = market.fairOdd;
    const ev = market.evPercent;
    const robustEV = market.robustEV;
    const label = market.marketLabel;
    const probPct = (prob * 100).toFixed(1);
    const modelPct = (modelProb * 100).toFixed(1);
    const marketPct = (marketProb * 100).toFixed(1);
    let text = `**${label}**: `;
    // Probabilidade
    text += `Prob. híbrida ${probPct}% (modelo: ${modelPct}%, mercado: ${marketPct}%). `;
    // Divergência
    if (Math.abs(divPP) > 2) {
        const dir = divPP > 0 ? 'acima' : 'abaixo';
        text += `Modelo ${Math.abs(divPP).toFixed(1)}pp ${dir} do mercado. `;
    }
    else {
        text += `Modelo alinhado com o mercado. `;
    }
    // Odd
    text += `Odd disponível ${odd.toFixed(2)} (justa: ${fairOdd.toFixed(2)}). `;
    // EV
    if (ev >= 4) {
        text += `EV positivo de +${ev.toFixed(1)}% — remunera adequadamente o risco. `;
    }
    else if (ev >= 0) {
        text += `EV marginal de +${ev.toFixed(1)}%. `;
    }
    else {
        text += `EV negativo de ${ev.toFixed(1)}% — odd não remunera o risco adequadamente. `;
    }
    // EV Robusto
    if (robustEV.isRobustValue) {
        text += `🛡️ VALUE ROBUSTO: mesmo no cenário pessimista EV = +${robustEV.pessimisticPct.toFixed(1)}%.`;
    }
    else if (robustEV.pessimisticPct < 0) {
        text += `⚠️ Cenário pessimista: EV = ${robustEV.pessimisticPct.toFixed(1)}% — edge frágil.`;
    }
    // Falso value
    if (market.isFalseValue) {
        text += ` ⚠️ POSSÍVEL FALSO VALUE: divergência elevada com confiança baixa no modelo.`;
    }
    return text;
}
/**
 * Ranqueia uma lista de mercados avaliados, ordenando por VALUE SCORE.
 * Inclui cálculos da Fase 3: EV Robusto, Incerteza, Explicação, Falso Value.
 */
export function rankMarkets(evaluations, weights = DEFAULT_SCORE_WEIGHTS) {
    const confidenceScore = evaluations[0]?.modelConfidence ?? 60;
    const ranked = evaluations.map(eval_ => {
        const ev = (eval_.modelProbability * eval_.odd) - 1;
        const evPercent = ev * 100;
        const fairOdd = 1 / eval_.modelProbability;
        const divergencePP = (eval_.modelProbability - eval_.marketProbability) * 100;
        const valueEdgePP = eval_.modelProbability - eval_.marketProbability;
        const score = calculateValueScore(eval_, weights);
        let evCategory;
        if (ev >= 0.08)
            evCategory = 'STRONG_VALUE';
        else if (ev >= 0.04)
            evCategory = 'MODERATE_VALUE';
        else if (ev >= 0.02)
            evCategory = 'MARGINAL_VALUE';
        else if (ev >= -0.02)
            evCategory = 'NEUTRAL';
        else
            evCategory = 'NO_VALUE';
        // Fase 3: Incerteza, EV Robusto, Falso Value
        const conf = eval_.modelConfidence ?? 60;
        const uncertaintyBand = calculateUncertaintyBand(eval_.modelProbability, conf);
        const robustEV = calculateRobustEV(eval_.modelProbability, eval_.odd, conf);
        const isFalseValue = detectFalseValue(eval_.modelProbability, eval_.marketProbability, conf);
        const partialMarket = {
            marketName: eval_.marketName,
            marketLabel: eval_.marketLabel,
            odd: eval_.odd,
            probability: eval_.modelProbability,
            modelProbability: eval_.modelProbability,
            marketProbability: eval_.marketProbability,
            fairOdd,
            ev,
            evPercent,
            evCategory,
            valueEdgePP,
            divergencePP,
            score,
            riskLevel: assessRisk(eval_.modelProbability),
            bookmaker: eval_.bookmaker,
            uncertaintyBand,
            robustEV,
            isFalseValue,
        };
        return {
            ...partialMarket,
            rank: 0,
            explanation: generateExplanation(partialMarket),
        };
    });
    // Ordenar por score (maior primeiro)
    ranked.sort((a, b) => b.score - a.score);
    // Atribuir rank
    ranked.forEach((m, i) => { m.rank = i + 1; });
    return ranked;
}
//# sourceMappingURL=ranking.js.map