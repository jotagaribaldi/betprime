import { Router } from 'express';
import { z } from 'zod';
import prisma from '../../config/database.js';
import { authMiddleware } from '../../middleware/auth.js';
const router = Router();
router.use(authMiddleware);
const bookmakerSchema = z.object({
    name: z.string().min(2),
    slug: z.string().min(2),
    logoUrl: z.string().url().optional(),
    active: z.boolean().optional(),
});
// GET /api/bookmakers
router.get('/', async (_req, res, next) => {
    try {
        const bookmakers = await prisma.bookmaker.findMany({
            where: { active: true },
            orderBy: { name: 'asc' },
        });
        res.json(bookmakers);
    }
    catch (err) {
        next(err);
    }
});
// POST /api/bookmakers
router.post('/', async (req, res, next) => {
    try {
        const data = bookmakerSchema.parse(req.body);
        const bookmaker = await prisma.bookmaker.create({ data });
        res.status(201).json(bookmaker);
    }
    catch (err) {
        next(err);
    }
});
// PUT /api/bookmakers/:id
router.put('/:id', async (req, res, next) => {
    try {
        const data = bookmakerSchema.partial().parse(req.body);
        const bookmaker = await prisma.bookmaker.update({
            where: { id: req.params.id },
            data,
        });
        res.json(bookmaker);
    }
    catch (err) {
        next(err);
    }
});
// DELETE /api/bookmakers/:id
router.delete('/:id', async (req, res, next) => {
    try {
        await prisma.bookmaker.delete({ where: { id: req.params.id } });
        res.status(204).end();
    }
    catch (err) {
        next(err);
    }
});
export default router;
