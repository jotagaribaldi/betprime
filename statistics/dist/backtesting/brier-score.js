/**
 * Calcula o Brier Score binário para um conjunto de eventos
 * BS = (1 / N) * sum((probabilidade - resultado)^2)
 *
 * Onde:
 * - 0.0 indica calibração perfeita (previu 100% no resultado correto)
 * - 0.25 indica modelo ingênuo (chutou 50% para tudo)
 * - 1.0 indica erro absoluto (previu 100% no lado oposto)
 */
export function calculateBrierScore(predictions) {
    if (!predictions || predictions.length === 0) {
        return {
            score: 0,
            count: 0,
            skillScore: 0,
        };
    }
    let totalSquaredError = 0;
    for (const pred of predictions) {
        const actual = pred.outcome ? 1 : 0;
        const prob = Math.max(0, Math.min(1, pred.probability));
        const error = prob - actual;
        totalSquaredError += error * error;
    }
    const score = totalSquaredError / predictions.length;
    // Brier Skill Score (BSS) em relação ao benchmark de 50% (BS_reference = 0.25)
    // BSS = 1 - (BS / BS_ref)
    const referenceBrier = 0.25;
    const skillScore = (1 - score / referenceBrier) * 100;
    return {
        score: Number(score.toFixed(4)),
        count: predictions.length,
        skillScore: Number(skillScore.toFixed(2)),
    };
}
/**
 * Calcula o Brier Score multiclasse (ex: 1X2)
 * BS = (1 / N) * sum_i sum_k (p_ik - o_ik)^2
 */
export function calculateMultiClassBrierScore(predictions) {
    if (!predictions || predictions.length === 0) {
        return {
            score: 0,
            count: 0,
            skillScore: 0,
        };
    }
    let totalSquaredError = 0;
    for (const pred of predictions) {
        const { probabilities, actualIndex } = pred;
        for (let k = 0; k < probabilities.length; k++) {
            const actual = k === actualIndex ? 1 : 0;
            const prob = Math.max(0, Math.min(1, probabilities[k] ?? 0));
            const error = prob - actual;
            totalSquaredError += error * error;
        }
    }
    // Média por amostra
    const score = totalSquaredError / predictions.length;
    // Para 3 classes (1X2), modelo ingênuo (1/3 cada) tem Brier = (1/3 - 1)^2 + (1/3 - 0)^2 + (1/3 - 0)^2 = 4/9 + 1/9 + 1/9 = 6/9 = 0.6667
    const referenceBrier = 0.6667;
    const skillScore = (1 - score / referenceBrier) * 100;
    return {
        score: Number(score.toFixed(4)),
        count: predictions.length,
        skillScore: Number(skillScore.toFixed(2)),
    };
}
//# sourceMappingURL=brier-score.js.map