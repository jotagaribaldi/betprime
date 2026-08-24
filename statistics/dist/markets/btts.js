// ============================================================
// BetPrime — BTTS (Both Teams To Score) Market
// ============================================================
/**
 * Calcula BTTS a partir da distribuição conjunta (matriz de placares).
 * BTTS SIM = P(home >= 1 E away >= 1) — derivado da matriz, NUNCA independente.
 */
export function calculateBTTS(matrix) {
    let bttsYes = 0;
    for (let i = 1; i < matrix.length; i++) {
        for (let j = 1; j < matrix[i].length; j++) {
            bttsYes += matrix[i][j];
        }
    }
    return {
        yes: bttsYes,
        no: 1 - bttsYes,
    };
}
//# sourceMappingURL=btts.js.map