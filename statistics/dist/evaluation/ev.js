// ============================================================
// BetPrime — Valor Esperado (EV)
// ============================================================
export const DEFAULT_EV_THRESHOLDS = {
    strongValue: 0.08,
    moderateValue: 0.04,
    marginalValue: 0.02,
    neutral: -0.02,
};
/**
 * Calcula o Valor Esperado (EV).
 * EV = (probabilidade_final × odd) - 1
 *
 * Exibido em porcentagem.
 * Um EV de +10% significa que, no longo prazo, cada R$1 apostado
 * retorna R$1.10 em média.
 */
export function calculateEV(probability, odd, thresholds = DEFAULT_EV_THRESHOLDS) {
    if (probability <= 0 || probability > 1)
        throw new Error('Probabilidade inválida');
    if (odd <= 0)
        throw new Error('Odd deve ser positiva');
    const ev = (probability * odd) - 1;
    const evPercent = ev * 100;
    let category;
    if (ev >= thresholds.strongValue)
        category = 'STRONG_VALUE';
    else if (ev >= thresholds.moderateValue)
        category = 'MODERATE_VALUE';
    else if (ev >= thresholds.marginalValue)
        category = 'MARGINAL_VALUE';
    else if (ev >= thresholds.neutral)
        category = 'NEUTRAL';
    else
        category = 'NO_VALUE';
    return { probability, odd, ev, evPercent, category };
}
/**
 * Texto descritivo da categoria de EV em PT-BR.
 */
export function evCategoryLabel(category) {
    switch (category) {
        case 'STRONG_VALUE': return '🟢 VALUE FORTE';
        case 'MODERATE_VALUE': return '🟢 VALUE MODERADO';
        case 'MARGINAL_VALUE': return '🟡 VALUE MARGINAL';
        case 'NEUTRAL': return '⚪ NEUTRO';
        case 'NO_VALUE': return '🔴 SEM VALUE';
    }
}
/**
 * Texto explicativo de EV negativo (educação estatística).
 */
export function evExplanation(result) {
    if (result.ev >= 0) {
        return `EV positivo de ${result.evPercent.toFixed(1)}%. O modelo estima que a odd ${result.odd.toFixed(2)} remunera adequadamente o risco para probabilidade de ${(result.probability * 100).toFixed(1)}%.`;
    }
    return `EV negativo de ${result.evPercent.toFixed(1)}%. Apesar da probabilidade ser ${(result.probability * 100).toFixed(1)}%, a odd ${result.odd.toFixed(2)} não remunera adequadamente o risco.`;
}
//# sourceMappingURL=ev.js.map