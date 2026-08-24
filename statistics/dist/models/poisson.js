// ============================================================
// BetPrime — Poisson Distribution Model
// ============================================================
const factorialCache = new Map();
export function factorial(n) {
    if (n < 0)
        throw new Error('Fatorial não definido para números negativos');
    if (n <= 1)
        return 1;
    const cached = factorialCache.get(n);
    if (cached !== undefined)
        return cached;
    const result = n * factorial(n - 1);
    factorialCache.set(n, result);
    return result;
}
function logFactorial(n) {
    if (n <= 1)
        return 0;
    let result = 0;
    for (let i = 2; i <= n; i++)
        result += Math.log(i);
    return result;
}
/** P(X = k) = (e^(-λ) × λ^k) / k! */
export function poissonPMF(k, lambda) {
    if (k < 0 || !Number.isInteger(k))
        throw new Error('k deve ser inteiro não-negativo');
    if (lambda < 0)
        throw new Error('lambda deve ser não-negativo');
    if (lambda === 0)
        return k === 0 ? 1 : 0;
    if (k > 20)
        return Math.exp(-lambda + k * Math.log(lambda) - logFactorial(k));
    return (Math.exp(-lambda) * Math.pow(lambda, k)) / factorial(k);
}
/** Distribuição de Poisson para 0..maxGoals */
export function poissonDistribution(lambda, maxGoals = 8) {
    const dist = [];
    for (let k = 0; k <= maxGoals; k++)
        dist.push(poissonPMF(k, lambda));
    return dist;
}
/** Gera matriz de placares: cell[i][j] = P(home=i) × P(away=j) */
export function generateScoreMatrix(lambdaHome, lambdaAway, maxGoals = 8) {
    const homeDist = poissonDistribution(lambdaHome, maxGoals);
    const awayDist = poissonDistribution(lambdaAway, maxGoals);
    const matrix = [];
    for (let i = 0; i <= maxGoals; i++) {
        matrix[i] = [];
        for (let j = 0; j <= maxGoals; j++) {
            matrix[i][j] = homeDist[i] * awayDist[j];
        }
    }
    return normalizeMatrix(matrix);
}
/** Normaliza matriz para soma = 1.0 */
export function normalizeMatrix(matrix) {
    let total = 0;
    for (const row of matrix)
        for (const cell of row)
            total += cell;
    if (total === 0)
        return matrix;
    return matrix.map(row => row.map(cell => cell / total));
}
export function matrixSum(matrix) {
    let total = 0;
    for (const row of matrix)
        for (const cell of row)
            total += cell;
    return total;
}
//# sourceMappingURL=poisson.js.map