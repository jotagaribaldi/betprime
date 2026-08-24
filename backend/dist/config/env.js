export const config = {
    port: parseInt(process.env.PORT || '3001', 10),
    jwtSecret: process.env.JWT_SECRET || 'betprime_dev_secret_key',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    corsOrigins: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:5173'],
};
