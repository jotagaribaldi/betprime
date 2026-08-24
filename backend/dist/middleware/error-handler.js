export class AppError extends Error {
    statusCode;
    message;
    constructor(statusCode, message) {
        super(message);
        this.statusCode = statusCode;
        this.message = message;
        this.name = 'AppError';
    }
}
export function errorHandler(err, _req, res, _next) {
    console.error(`[ERROR] ${err.name}: ${err.message}`);
    if (err instanceof AppError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
    }
    // Prisma errors
    if (err.constructor.name === 'PrismaClientKnownRequestError') {
        const prismaErr = err;
        if (prismaErr.code === 'P2002') {
            res.status(409).json({ error: 'Registro duplicado. Este item já existe.' });
            return;
        }
        if (prismaErr.code === 'P2025') {
            res.status(404).json({ error: 'Registro não encontrado.' });
            return;
        }
    }
    // Zod validation errors
    if (err.name === 'ZodError') {
        const zodErr = err;
        res.status(400).json({
            error: 'Dados inválidos',
            details: zodErr.errors?.map((e) => ({
                field: e.path?.join('.'),
                message: e.message,
            })),
        });
        return;
    }
    res.status(500).json({ error: 'Erro interno do servidor' });
}
