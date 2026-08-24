import { Router } from 'express';
import { z } from 'zod';
import prisma from '../../config/database.js';
import { authMiddleware } from '../../middleware/auth.js';
const router = Router();
router.use(authMiddleware);
const oddSchema = z.object({
    matchId: z.string().uuid(),
    bookmakerId: z.string().uuid(),
    marketType: z.string().min(1),
    selection: z.string().min(1),
    value: z.number().positive(),
});
const oddsBatchSchema = z.object({
    matchId: z.string().uuid(),
    bookmakerId: z.string().uuid(),
    odds: z.array(z.object({
        marketType: z.string().min(1),
        selection: z.string().min(1),
        value: z.number().positive(),
    })),
});
// GET /api/odds/match/:matchId
router.get('/match/:matchId', async (req, res, next) => {
    try {
        const odds = await prisma.odd.findMany({
            where: { matchId: req.params.matchId },
            include: { bookmaker: { select: { name: true, slug: true } } },
            orderBy: [{ marketType: 'asc' }, { selection: 'asc' }],
        });
        // Agrupar por mercado e seleção
        const grouped = {};
        for (const odd of odds) {
            if (!grouped[odd.marketType])
                grouped[odd.marketType] = {};
            if (!grouped[odd.marketType][odd.selection])
                grouped[odd.marketType][odd.selection] = [];
            grouped[odd.marketType][odd.selection].push({
                bookmaker: odd.bookmaker.name,
                odd: odd.value,
                bookmakerId: odd.bookmakerId,
            });
        }
        res.json({ raw: odds, grouped });
    }
    catch (err) {
        next(err);
    }
});
// POST /api/odds
router.post('/', async (req, res, next) => {
    try {
        const data = oddSchema.parse(req.body);
        const odd = await prisma.odd.upsert({
            where: {
                matchId_bookmakerId_marketType_selection: {
                    matchId: data.matchId,
                    bookmakerId: data.bookmakerId,
                    marketType: data.marketType,
                    selection: data.selection,
                },
            },
            update: { value: data.value },
            create: data,
        });
        res.status(201).json(odd);
    }
    catch (err) {
        next(err);
    }
});
// POST /api/odds/batch — insere múltiplas odds de uma casa para uma partida
router.post('/batch', async (req, res, next) => {
    try {
        const data = oddsBatchSchema.parse(req.body);
        const results = await prisma.$transaction(data.odds.map(odd => prisma.odd.upsert({
            where: {
                matchId_bookmakerId_marketType_selection: {
                    matchId: data.matchId,
                    bookmakerId: data.bookmakerId,
                    marketType: odd.marketType,
                    selection: odd.selection,
                },
            },
            update: { value: odd.value },
            create: {
                matchId: data.matchId,
                bookmakerId: data.bookmakerId,
                ...odd,
            },
        })));
        res.status(201).json({ count: results.length, odds: results });
    }
    catch (err) {
        next(err);
    }
});
// DELETE /api/odds/:id
router.delete('/:id', async (req, res, next) => {
    try {
        await prisma.odd.delete({ where: { id: req.params.id } });
        res.status(204).end();
    }
    catch (err) {
        next(err);
    }
});
export default router;
