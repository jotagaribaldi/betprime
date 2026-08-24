import { Router } from 'express';
import { z } from 'zod';
import prisma from '../../config/database.js';
import { authMiddleware } from '../../middleware/auth.js';
const router = Router();
router.use(authMiddleware);
const teamSchema = z.object({
    name: z.string().min(2),
    shortName: z.string().optional(),
    country: z.string().optional(),
    league: z.string().optional(),
});
// GET /api/teams
router.get('/', async (_req, res, next) => {
    try {
        const teams = await prisma.team.findMany({ orderBy: { name: 'asc' } });
        res.json(teams);
    }
    catch (err) {
        next(err);
    }
});
// POST /api/teams
router.post('/', async (req, res, next) => {
    try {
        const data = teamSchema.parse(req.body);
        const team = await prisma.team.create({ data });
        res.status(201).json(team);
    }
    catch (err) {
        next(err);
    }
});
// GET /api/teams/search?q=
router.get('/search', async (req, res, next) => {
    try {
        const q = req.query.q || '';
        const teams = await prisma.team.findMany({
            where: { name: { contains: q, mode: 'insensitive' } },
            take: 20,
            orderBy: { name: 'asc' },
        });
        res.json(teams);
    }
    catch (err) {
        next(err);
    }
});
// DELETE /api/teams/:id
router.delete('/:id', async (req, res, next) => {
    try {
        await prisma.team.delete({ where: { id: req.params.id } });
        res.status(204).end();
    }
    catch (err) {
        next(err);
    }
});
export default router;
