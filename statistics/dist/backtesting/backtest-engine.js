import { calculateBrierScore } from './brier-score.js';
import { calculateLogLoss } from './log-loss.js';
import { calculatePortfolioCLV } from './clv.js';
/**
 * Processa um histórico de registros de apostas e gera relatório consolidado de Backtesting
 */
export function runBacktest(records, initialBankroll = 1000) {
    if (!records || records.length === 0) {
        return {
            totalBets: 0,
            wins: 0,
            losses: 0,
            pushes: 0,
            hitRate: 0,
            totalStaked: 0,
            totalProfit: 0,
            roi: 0,
            yield: 0,
            maxDrawdown: 0,
            avgClvPercent: 0,
            beatClosingRate: 0,
            overallBrierScore: 0,
            overallLogLoss: 0,
            equityCurve: [{ betIndex: 0, cumulativeProfit: 0, bankroll: initialBankroll }],
        };
    }
    let wins = 0;
    let losses = 0;
    let pushes = 0;
    let totalStaked = 0;
    let totalProfit = 0;
    let currentBankroll = initialBankroll;
    let peakBankroll = initialBankroll;
    let maxDrawdown = 0;
    const equityCurve = [
        { betIndex: 0, cumulativeProfit: 0, bankroll: initialBankroll },
    ];
    const brierInputs = [];
    const logLossInputs = [];
    records.forEach((rec, idx) => {
        totalStaked += rec.stake;
        let pnl = 0;
        if (rec.isWin === true) {
            wins++;
            pnl = rec.stake * (rec.placedOdd - 1);
            brierInputs.push({ probability: rec.modelProb, outcome: true });
            logLossInputs.push({ probability: rec.modelProb, outcome: true });
        }
        else if (rec.isWin === false) {
            losses++;
            pnl = -rec.stake;
            brierInputs.push({ probability: rec.modelProb, outcome: false });
            logLossInputs.push({ probability: rec.modelProb, outcome: false });
        }
        else {
            // Push / Reembolso
            pushes++;
            pnl = 0;
        }
        totalProfit += pnl;
        currentBankroll += pnl;
        if (currentBankroll > peakBankroll) {
            peakBankroll = currentBankroll;
        }
        const drawdown = peakBankroll > 0 ? ((peakBankroll - currentBankroll) / peakBankroll) * 100 : 0;
        if (drawdown > maxDrawdown) {
            maxDrawdown = drawdown;
        }
        equityCurve.push({
            betIndex: idx + 1,
            cumulativeProfit: Number(totalProfit.toFixed(2)),
            bankroll: Number(currentBankroll.toFixed(2)),
        });
    });
    const decisiveBets = wins + losses;
    const hitRate = decisiveBets > 0 ? (wins / decisiveBets) * 100 : 0;
    const roi = totalStaked > 0 ? (totalProfit / totalStaked) * 100 : 0;
    const yieldPct = totalStaked > 0 ? (totalProfit / totalStaked) * 100 : 0;
    const clvStats = calculatePortfolioCLV(records);
    const brierResult = calculateBrierScore(brierInputs);
    const logLossResult = calculateLogLoss(logLossInputs);
    return {
        totalBets: records.length,
        wins,
        losses,
        pushes,
        hitRate: Number(hitRate.toFixed(2)),
        totalStaked: Number(totalStaked.toFixed(2)),
        totalProfit: Number(totalProfit.toFixed(2)),
        roi: Number(roi.toFixed(2)),
        yield: Number(yieldPct.toFixed(2)),
        maxDrawdown: Number(maxDrawdown.toFixed(2)),
        avgClvPercent: clvStats.avgClvPercent,
        beatClosingRate: clvStats.beatClosingRate,
        overallBrierScore: brierResult.score,
        overallLogLoss: logLossResult.loss,
        equityCurve,
    };
}
//# sourceMappingURL=backtest-engine.js.map