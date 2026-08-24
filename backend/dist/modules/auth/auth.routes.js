import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../../config/database.js';
import { config } from '../../config/env.js';
import { AppError } from '../../middleware/error-handler.js';
import { authMiddleware } from '../../middleware/auth.js';
const router = Router();
// Validation schemas
const registerSchema = z.object({
    name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
    email: z.string().email('Email inválido'),
    password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres'),
});
const loginSchema = z.object({
    email: z.string().email('Email inválido'),
    password: z.string().min(1, 'Senha é obrigatória'),
});
function generateToken(userId, email, role) {
    return jwt.sign({ userId, email, role }, config.jwtSecret, {
        expiresIn: config.jwtExpiresIn,
    });
}
// POST /api/auth/register
router.post('/register', async (req, res, next) => {
    try {
        const data = registerSchema.parse(req.body);
        const existing = await prisma.user.findUnique({ where: { email: data.email } });
        if (existing)
            throw new AppError(409, 'Este email já está cadastrado');
        const hashedPassword = await bcrypt.hash(data.password, 12);
        const user = await prisma.user.create({
            data: {
                name: data.name,
                email: data.email,
                password: hashedPassword,
            },
            select: { id: true, name: true, email: true, role: true, createdAt: true },
        });
        const token = generateToken(user.id, user.email, user.role);
        res.status(201).json({ user, token });
    }
    catch (err) {
        next(err);
    }
});
// POST /api/auth/login
router.post('/login', async (req, res, next) => {
    try {
        const data = loginSchema.parse(req.body);
        const user = await prisma.user.findUnique({ where: { email: data.email } });
        if (!user)
            throw new AppError(401, 'Credenciais inválidas');
        const validPassword = await bcrypt.compare(data.password, user.password);
        if (!validPassword)
            throw new AppError(401, 'Credenciais inválidas');
        const token = generateToken(user.id, user.email, user.role);
        res.json({
            user: { id: user.id, name: user.name, email: user.email, role: user.role },
            token,
        });
    }
    catch (err) {
        next(err);
    }
});
// GET /api/auth/me
router.get('/me', authMiddleware, async (req, res, next) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.userId },
            select: { id: true, name: true, email: true, role: true, createdAt: true },
        });
        if (!user)
            throw new AppError(404, 'Usuário não encontrado');
        res.json(user);
    }
    catch (err) {
        next(err);
    }
});
export default router;
