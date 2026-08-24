// ============================================================
// BetPrime — Match Result (1X2) Market
// ============================================================
/**
 * Calcula probabilidades 1X2 a partir da matriz de placares.
 * Home Win: soma de todas as células onde i > j
 * Draw: soma de todas as células onde i === j
 * Away Win: soma de todas as células onde i < j
 */
export function calculateMatchResult(matrix) {
    let homeWin = 0;
    let draw = 0;
    let awayWin = 0;
    for (let i = 0; i < matrix.length; i++) {
        for (let j = 0; j < matrix[i].length; j++) {
            if (i > j)
                homeWin += matrix[i][j];
            else if (i === j)
                draw += matrix[i][j];
            else
                awayWin += matrix[i][j];
        }
    }
    // Normalizar para garantir soma = 1.0
    const total = homeWin + draw + awayWin;
    return {
        homeWin: homeWin / total,
        draw: draw / total,
        awayWin: awayWin / total,
    };
}
//# sourceMappingURL=match-result.js.map