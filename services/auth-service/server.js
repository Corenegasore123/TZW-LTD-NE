/**
 * @file server.js
 * TZW Auth Service ? entry point (port 5001, database auth_db).
 */

require('dotenv').config();

const express = require('express');
const cookieParser = require('cookie-parser');
const swaggerUi = require('swagger-ui-express');
const {
  createLogger,
  errorHandler,
  createRateLimiter,
  securityMiddleware,
} = require('@tzw-ltd/shared');

const { PORT, CORS_ORIGIN } = require('./config/env');
const { swaggerSpec } = require('./config/swagger');
const { sequelize, testConnection } = require('./models');
const authRoutes = require('./routes/auth.routes');
const adminRoutes = require('./routes/admin.routes');
const settingsRoutes = require('./routes/settings.routes');
const auditRoutes = require('./routes/audit.routes');
const internalRoutes = require('./routes/internal.routes');

const logger = createLogger('auth-service');

const app = express();
app.locals.logger = logger;
app.set('trust proxy', 1);

securityMiddleware({ cors: { origin: CORS_ORIGIN, credentials: true } }).forEach((mw) =>
  app.use(mw)
);

app.use(
  createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: 'Too many requests from this IP',
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    logger.info('HTTP', {
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs: Date.now() - start,
      ip: req.ip,
    });
  });
  next();
});

app.get('/health', async (req, res) => {
  try {
    await sequelize.authenticate();
    return res.status(200).json({
      success: true,
      message: 'auth-service healthy',
      data: { service: 'auth-service', database: 'connected' },
      pagination: null,
    });
  } catch (err) {
    logger.error('Health check failed', { err: err.message });
    return res.status(503).json({
      success: false,
      message: 'auth-service unhealthy',
      data: { database: 'disconnected' },
      pagination: null,
    });
  }
});

app.use('/auth', authRoutes);
app.use('/auth/admin', adminRoutes);
app.use('/auth/settings', settingsRoutes);
app.use('/auth/audit-logs', auditRoutes);
app.use('/auth/internal', internalRoutes);

app.use('/auth/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
    data: null,
    pagination: null,
  });
});

app.use(errorHandler);

async function start() {
  try {
    await testConnection();
    logger.info('Connected to auth_db', {
      host: process.env.DB_HOST || process.env.AUTH_DB_HOST,
      database: process.env.DB_NAME || process.env.AUTH_DB_NAME,
    });
  } catch (err) {
    logger.error('Database connection failed at startup', { err: err.message });
    process.exit(1);
  }

  app.listen(PORT, () => {
    logger.info(`auth-service listening on port ${PORT}`);
  });
}

start();

module.exports = app;
