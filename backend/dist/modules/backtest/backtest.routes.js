import { Router } from 'express';
import { z } from 'zod';
import prisma from '../../config/database.js';
import { authMiddleware } from '../../middleware/auth.js';
import { runBacktest, calculateBrierScore, calculateCLV } from '@betprime/statistics';
const settleRouter = Router();
settleRouter.use(authMiddleware);
const backtestRouter = Router();
backtestRouter.use(authMiddleware);
const settleSchema = z.object({
    homeScoreFinal: z.number().int().min(0),
    awayScoreFinal: z.number().int().min(0),
    closingOdds: z.record(z.string(), z.number().positive()).optional(),
    selectedMarketName: z.string().optional(),
    placedOdd: z.number().positive().optional(),
    stake: z.number().positive().default(100),
});
// POST /api/analyses/:id/settle — Liquidar uma análise
settleRouter.post('/:id/settle', async (req, res, next) => {
    try {
        const analysisId = req.params.id;
        const data = settleSchema.parse(req.body);
        const existing = await prisma.analysis.findUniqueOrThrow({
            where: { id: analysisId },
            include: {
                match: {
                    include: {
                        homeTeam: true,
                        awayTeam: true,
                    },
                },
            },
        });
        if (existing.userId !== req.user.userId) {
            res.status(403).json({ error: 'Acesso negado' });
            return;
        }
        const homeGoals = data.homeScoreFinal;
        const awayGoals = data.awayScoreFinal;
        // Atualiza também no modelo Match se necessário
        await prisma.match.update({
            where: { id: existing.matchId },
            data: {
                homeScore: homeGoals,
                awayScore: awayGoals,
                status: 'FINISHED',
            },
        });
        // Determinar resultado do 1X2 ou do mercado escolhido
        const marketName = data.selectedMarketName || `${existing.match.homeTeam.name} Vence`;
        const modelProb = existing.homeWinProb;
        const placedOdd = data.placedOdd || 2.0;
        let isWin = null;
        if (homeGoals > awayGoals) {
            isWin = true;
        }
        else if (homeGoals === awayGoals) {
            isWin = false;
        }
        else {
            isWin = false;
        }
        const pnl = isWin ? data.stake * (placedOdd - 1) : -data.stake;
        const brierResult = calculateBrierScore([{ probability: modelProb, outcome: isWin }]);
        let clvPercent = null;
        if (data.closingOdds && data.closingOdds['home']) {
            const clv = calculateCLV(placedOdd, data.closingOdds['home']);
            clvPercent = clv.clvPercent;
        }
        const updated = await prisma.analysis.update({
            where: { id: analysisId },
            data: {
                homeScoreFinal: homeGoals,
                awayScoreFinal: awayGoals,
                closingOdds: data.closingOdds ? JSON.stringify(data.closingOdds) : undefined,
                isSettled: true,
                settledAt: new Date(),
                profitPnl: pnl,
                brierScore: brierResult.score,
                clvPercent: clvPercent,
            },
        });
        res.json({
            message: 'Análise liquidada com sucesso',
            analysis: updated,
            isWin,
            pnl,
            brierScore: brierResult.score,
            clvPercent,
        });
    }
    catch (err) {
        next(err);
    }
});
// GET /api/backtest/metrics — Retornar métricas consolidadas de backtesting
backtestRouter.get('/metrics', async (req, res, next) => {
    try {
        const settledAnalyses = await prisma.analysis.findMany({
            where: {
                userId: req.user.userId,
                isSettled: true,
            },
            include: {
                match: {
                    include: {
                        homeTeam: true,
                        awayTeam: true,
                    },
                },
            },
            orderBy: { settledAt: 'asc' },
        });
        const records = settledAnalyses.map((a) => {
            const homeGoals = a.homeScoreFinal ?? 0;
            const awayGoals = a.awayScoreFinal ?? 0;
            const isWin = a.profitPnl !== null ? a.profitPnl > 0 : homeGoals > awayGoals;
            let closingOdd = undefined;
            if (a.closingOdds) {
                try {
                    const parsed = typeof a.closingOdds === 'string' ? JSON.parse(a.closingOdds) : a.closingOdds;
                    if (parsed && typeof parsed.home === 'number') {
                        closingOdd = parsed.home;
                    }
                }
                catch {
                    // ignore JSON parse error
                }
            }
            return {
                analysisId: a.id,
                homeTeam: a.match.homeTeam.name,
                awayTeam: a.match.awayTeam.name,
                marketName: `${a.match.homeTeam.name} Vence`,
                modelProb: a.homeWinProb,
                placedOdd: 2.0, // odd padrão se não informada
                closingOdd,
                stake: 100,
                actualHomeGoals: homeGoals,
                actualAwayGoals: awayGoals,
                isWin,
            };
        });
        const summary = runBacktest(records, 1000);
        res.json(summary);
    }
    catch (err) {
        next(err);
    }
});
// GET /api/backtest/history — Retornar histórico de análises liquidadas
backtestRouter.get('/history', async (req, res, next) => {
    try {
        const history = await prisma.analysis.findMany({
            where: {
                userId: req.user.userId,
                isSettled: true,
            },
            include: {
                match: {
                    include: {
                        homeTeam: { select: { name: true } },
                        awayTeam: { select: { name: true } },
                    },
                },
            },
            orderBy: { settledAt: 'desc' },
        });
        res.json(history);
    }
    catch (err) {
        next(err);
    }
});
export { settleRouter, backtestRouter };
