/**
 * @file app.js
 * Express application factory for inspection-service.
 */

const express = require('express');
const {
  createLogger,
  errorHandler,
  createHelmetMiddleware,
  createCorsMiddleware,
  createRateLimiter,
  SERVICE_MESH_RATE_LIMIT,
} = require('@tzw-ltd/shared');
const { CORS_ORIGIN, NODE_ENV } = require('./config/env');
const routes = require('./routes');
const { mountSwagger } = require('./swagger');
const { sequelize } = require('./models');

const SERVICE_NAME = 'inspection-service';
const log = createLogger(SERVICE_NAME);

/**
 * @returns {import('express').Express}
 */
function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.locals.logger = log;

  app.use(createHelmetMiddleware());
  app.use(createCorsMiddleware({ origin: CORS_ORIGIN }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use(createRateLimiter(SERVICE_MESH_RATE_LIMIT));

  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      log.info('HTTP', {
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Date.now() - start,
      });
    });
    next();
  });

  /**
   * @openapi
   * /health:
   *   get:
   *     summary: Service health check
   *     tags: [Health]
   *     responses:
   *       200:
   *         description: Service and database healthy
   *       503:
   *         description: Database unreachable
   */
  app.get('/health', async (req, res) => {
    try {
      await sequelize.authenticate();
      return res.status(200).json({
        success: true,
        message: 'inspection-service healthy',
        data: { service: SERVICE_NAME, database: 'connected', env: NODE_ENV },
        pagination: null,
      });
    } catch (err) {
      log.error('Health check failed', { message: err.message });
      return res.status(503).json({
        success: false,
        message: 'inspection-service unhealthy',
        data: { database: 'disconnected' },
        pagination: null,
      });
    }
  });

  mountSwagger(app);
  app.use(routes);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp, log };
