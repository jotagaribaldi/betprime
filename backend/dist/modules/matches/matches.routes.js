import { Router } from 'express';
import { z } from 'zod';
import prisma from '../../config/database.js';
import { authMiddleware } from '../../middleware/auth.js';
const router = Router();
router.use(authMiddleware);
const matchSchema = z.object({
    homeTeamId: z.string().uuid(),
    awayTeamId: z.string().uuid(),
    date: z.string().datetime({ offset: true }).or(z.string()),
    competition: z.string().optional(),
    stadium: z.string().optional(),
});
// GET /api/matches
router.get('/', async (req, res, next) => {
    try {
        const status = req.query.status;
        const matches = await prisma.match.findMany({
            where: status ? { status: status } : undefined,
            include: {
                homeTeam: { select: { name: true, shortName: true } },
                awayTeam: { select: { name: true, shortName: true } },
                _count: { select: { odds: true, analyses: true } },
            },
            orderBy: { date: 'desc' },
            take: 50,
        });
        res.json(matches);
    }
    catch (err) {
        next(err);
    }
});
// GET /api/matches/:id
router.get('/:id', async (req, res, next) => {
    try {
        const match = await prisma.match.findUniqueOrThrow({
            where: { id: req.params.id },
            include: {
                homeTeam: true,
                awayTeam: true,
                odds: {
                    include: { bookmaker: { select: { name: true, slug: true } } },
                    orderBy: [{ marketType: 'asc' }, { selection: 'asc' }],
                },
                analyses: {
                    orderBy: { createdAt: 'desc' },
                    take: 5,
                    select: {
                        id: true, lambdaHome: true, lambdaAway: true,
                        homeWinProb: true, drawProb: true, awayWinProb: true,
                        totalExpected: true, createdAt: true,
                    },
                },
            },
        });
        res.json(match);
    }
    catch (err) {
        next(err);
    }
});
// POST /api/matches
router.post('/', async (req, res, next) => {
    try {
        const data = matchSchema.parse(req.body);
        const match = await prisma.match.create({
            data: {
                homeTeamId: data.homeTeamId,
                awayTeamId: data.awayTeamId,
                date: new Date(data.date),
                competition: data.competition,
                stadium: data.stadium,
            },
            include: {
                homeTeam: { select: { name: true } },
                awayTeam: { select: { name: true } },
            },
        });
        res.status(201).json(match);
    }
    catch (err) {
        next(err);
    }
});
// PUT /api/matches/:id/result — registra resultado final
router.put('/:id/result', async (req, res, next) => {
    try {
        const schema = z.object({
            homeScore: z.number().int().min(0),
            awayScore: z.number().int().min(0),
        });
        const data = schema.parse(req.body);
        const match = await prisma.match.update({
            where: { id: req.params.id },
            data: { ...data, status: 'FINISHED' },
        });
        res.json(match);
    }
    catch (err) {
        next(err);
    }
});
// DELETE /api/matches/:id
router.delete('/:id', async (req, res, next) => {
    try {
        await prisma.match.delete({ where: { id: req.params.id } });
        res.status(204).end();
    }
    catch (err) {
        next(err);
    }
});
export default router;
