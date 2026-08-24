// ============================================================
// BetPrime — Exact Score Market
// ============================================================
/**
 * Extrai probabilidades dos placares exatos da matriz,
 * ordenados por probabilidade (maior primeiro).
 */
export function calculateExactScores(matrix, topN = 20) {
    const scores = [];
    for (let i = 0; i < matrix.length; i++) {
        for (let j = 0; j < matrix[i].length; j++) {
            scores.push({
                homeGoals: i,
                awayGoals: j,
                probability: matrix[i][j],
            });
        }
    }
    scores.sort((a, b) => b.probability - a.probability);
    return scores.slice(0, topN);
}
//# sourceMappingURL=exact-score.js.map