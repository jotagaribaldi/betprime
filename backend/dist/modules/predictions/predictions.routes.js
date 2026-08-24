import { Router } from 'express';
import { z } from 'zod';
import prisma from '../../config/database.js';
import { authMiddleware } from '../../middleware/auth.js';
const router = Router();
router.use(authMiddleware);
const analysisSchema = z.object({
    matchId: z.string().uuid().optional(),
    homeTeamName: z.string().optional(),
    awayTeamName: z.string().optional(),
    date: z.string().optional(),
    competition: z.string().optional(),
    stadium: z.string().optional(),
    lambdaHome: z.number().positive(),
    lambdaAway: z.number().positive(),
    homeWinProb: z.number().min(0).max(1),
    drawProb: z.number().min(0).max(1),
    awayWinProb: z.number().min(0).max(1),
    totalExpected: z.number().positive(),
    marketsData: z.any().optional(),
    rankingData: z.any().optional(),
    odds: z.array(z.object({
        bookmakerId: z.string(),
        market: z.string(),
        outcome: z.string(),
        oddValue: z.number().positive()
    })).optional()
});
// GET /api/analyses — lista análises do usuário logado
router.get('/', async (req, res, next) => {
    try {
        const analyses = await prisma.analysis.findMany({
            where: { userId: req.user.userId },
            include: {
                match: {
                    include: {
                        homeTeam: { select: { name: true, shortName: true } },
                        awayTeam: { select: { name: true, shortName: true } },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
            take: 50,
        });
        res.json(analyses);
    }
    catch (err) {
        next(err);
    }
});
// GET /api/analyses/:id
router.get('/:id', async (req, res, next) => {
    try {
        const analysis = await prisma.analysis.findUniqueOrThrow({
            where: { id: req.params.id },
            include: {
                match: {
                    include: {
                        homeTeam: true,
                        awayTeam: true,
                        odds: {
                            include: { bookmaker: { select: { name: true, slug: true } } },
                        },
                    },
                },
            },
        });
        if (analysis.userId !== req.user.userId) {
            res.status(403).json({ error: 'Acesso negado' });
            return;
        }
        res.json(analysis);
    }
    catch (err) {
        next(err);
    }
});
// POST /api/analyses — salvar uma análise
router.post('/', async (req, res, next) => {
    try {
        const data = analysisSchema.parse(req.body);
        let matchId = data.matchId;
        if (!matchId) {
            if (!data.homeTeamName || !data.awayTeamName) {
                res.status(400).json({ error: 'matchId ou times são obrigatórios' });
                return;
            }
            // 1. Resolver/Criar Times
            const homeTeam = await prisma.team.upsert({
                where: { name: data.homeTeamName },
                update: {},
                create: { name: data.homeTeamName },
            });
            const awayTeam = await prisma.team.upsert({
                where: { name: data.awayTeamName },
                update: {},
                create: { name: data.awayTeamName },
            });
            // 2. Resolver/Criar Match
            const matchDate = data.date ? new Date(data.date) : new Date();
            const matchStart = new Date(matchDate);
            matchStart.setHours(0, 0, 0, 0);
            const matchEnd = new Date(matchDate);
            matchEnd.setHours(23, 59, 59, 999);
            let match = await prisma.match.findFirst({
                where: {
                    homeTeamId: homeTeam.id,
                    awayTeamId: awayTeam.id,
                    date: {
                        gte: matchStart,
                        lte: matchEnd
                    }
                }
            });
            if (!match) {
                match = await prisma.match.create({
                    data: {
                        homeTeamId: homeTeam.id,
                        awayTeamId: awayTeam.id,
                        date: matchDate,
                        competition: data.competition || 'Brasileirão Série A',
                        stadium: data.stadium || '',
                    }
                });
            }
            matchId = match.id;
        }
        // 3. Resolver/Criar Odds
        if (data.odds && data.odds.length > 0) {
            for (const odd of data.odds) {
                await prisma.odd.upsert({
                    where: {
                        matchId_bookmakerId_marketType_selection: {
                            matchId: matchId,
                            bookmakerId: odd.bookmakerId,
                            marketType: odd.market,
                            selection: odd.outcome,
                        }
                    },
                    update: {
                        value: odd.oddValue,
                    },
                    create: {
                        matchId: matchId,
                        bookmakerId: odd.bookmakerId,
                        marketType: odd.market,
                        selection: odd.outcome,
                        value: odd.oddValue,
                    }
                });
            }
        }
        // 4. Criar Análise
        const analysis = await prisma.analysis.create({
            data: {
                userId: req.user.userId,
                matchId: matchId,
                lambdaHome: data.lambdaHome,
                lambdaAway: data.lambdaAway,
                homeWinProb: data.homeWinProb,
                drawProb: data.drawProb,
                awayWinProb: data.awayWinProb,
                totalExpected: data.totalExpected,
                marketsData: data.marketsData || {},
                rankingData: data.rankingData ?? null,
            },
        });
        res.status(201).json(analysis);
    }
    catch (err) {
        next(err);
    }
});
// PUT /api/analyses/:id — atualizar uma análise existente
router.put('/:id', async (req, res, next) => {
    try {
        const existing = await prisma.analysis.findUniqueOrThrow({
            where: { id: req.params.id },
        });
        if (existing.userId !== req.user.userId) {
            res.status(403).json({ error: 'Acesso negado' });
            return;
        }
        const data = analysisSchema.parse(req.body);
        // Atualiza odds se fornecidas
        if (data.odds && data.odds.length > 0) {
            const matchId = existing.matchId;
            for (const odd of data.odds) {
                await prisma.odd.upsert({
                    where: {
                        matchId_bookmakerId_marketType_selection: {
                            matchId,
                            bookmakerId: odd.bookmakerId,
                            marketType: odd.market,
                            selection: odd.outcome,
                        }
                    },
                    update: { value: odd.oddValue },
                    create: {
                        matchId,
                        bookmakerId: odd.bookmakerId,
                        marketType: odd.market,
                        selection: odd.outcome,
                        value: odd.oddValue,
                    }
                });
            }
        }
        const updated = await prisma.analysis.update({
            where: { id: req.params.id },
            data: {
                lambdaHome: data.lambdaHome,
                lambdaAway: data.lambdaAway,
                homeWinProb: data.homeWinProb,
                drawProb: data.drawProb,
                awayWinProb: data.awayWinProb,
                totalExpected: data.totalExpected,
                marketsData: data.marketsData || {},
                rankingData: data.rankingData ?? null,
            },
        });
        res.json(updated);
    }
    catch (err) {
        next(err);
    }
});
// DELETE /api/analyses/:id
router.delete('/:id', async (req, res, next) => {
    try {
        const analysis = await prisma.analysis.findUniqueOrThrow({
            where: { id: req.params.id },
        });
        if (analysis.userId !== req.user.userId) {
            res.status(403).json({ error: 'Acesso negado' });
            return;
        }
        await prisma.analysis.delete({ where: { id: req.params.id } });
        res.status(204).end();
    }
    catch (err) {
        next(err);
    }
});
export default router;
