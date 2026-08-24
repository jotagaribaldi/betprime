// ============================================================
// BetPrime — Over/Under Market
// ============================================================
/**
 * Calcula a distribuição do total de gols a partir da matriz de placares.
 */
export function calculateGoalsDistribution(matrix) {
    const maxK = (matrix.length - 1) * 2; // máximo teórico de gols
    const distribution = [];
    // P(total = k) = soma de P(i, j) onde i + j = k
    for (let k = 0; k <= Math.min(maxK, 5); k++) {
        let prob = 0;
        for (let i = 0; i < matrix.length; i++) {
            const j = k - i;
            if (j >= 0 && j < matrix[i].length) {
                prob += matrix[i][j];
            }
        }
        distribution.push(prob);
    }
    // P(total >= 6)
    let sixPlus = 0;
    for (let i = 0; i < matrix.length; i++) {
        for (let j = 0; j < matrix[i].length; j++) {
            if (i + j >= 6)
                sixPlus += matrix[i][j];
        }
    }
    return { distribution, sixPlus };
}
/**
 * Calcula probabilidades Over/Under para todas as linhas padrão.
 * Derivadas diretamente da matriz de placares — nunca independentes.
 */
export function calculateOverUnder(matrix) {
    const lines = [0.5, 1.5, 2.5, 3.5, 4.5, 5.5];
    const results = [];
    for (const line of lines) {
        let under = 0;
        const threshold = Math.floor(line); // ex: 2.5 -> 2
        for (let i = 0; i < matrix.length; i++) {
            for (let j = 0; j < matrix[i].length; j++) {
                if (i + j <= threshold)
                    under += matrix[i][j];
            }
        }
        const over = 1 - under;
        results.push({ line, over, under });
    }
    return results;
}
//# sourceMappingURL=over-under.js.map