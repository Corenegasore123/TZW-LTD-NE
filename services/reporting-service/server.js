/**
 * @file server.js
 * FEMS Reporting Service — entry point (port 5005, NO database).
 *
 * Startup sequence:
 * 1. Load environment (config/env.js)
 * 2. Create Winston logger via @tzw-ltd/shared
 * 3. Apply security middleware (helmet, CORS, rate limit)
 * 4. Mount routes at /reports (gateway forwards /api/reports → /reports)
 * 5. Expose Swagger UI at /reports/docs and GET /health
 * 6. Register global errorHandler last
 *
 * All report data is aggregated by HTTP calls documented in clients/upstream.client.js.
 */

require('dotenv').config();

const express = require('express');
const swaggerUi = require('swagger-ui-express');
const {
  createLogger,
  errorHandler,
  createRateLimiter,
  SERVICE_MESH_RATE_LIMIT,
  securityMiddleware,
} = require('@tzw-ltd/shared');

const { PORT, CORS_ORIGIN, NODE_ENV } = require('./config/env');
const { swaggerSpec } = require('./config/swagger');
const reportRoutes = require('./routes/report.routes');

/** Winston logger — console + logs/service.log */
const logger = createLogger('reporting-service');

const app = express();

app.locals.logger = logger;

/** Trust gateway/nginx for correct req.ip in logs */
app.set('trust proxy', 1);

securityMiddleware({ cors: { origin: CORS_ORIGIN, credentials: true } }).forEach((mw) =>
  app.use(mw)
);

app.use(createRateLimiter(SERVICE_MESH_RATE_LIMIT));

app.use(express.json({ limit: '1mb' }));

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    logger.info('HTTP', {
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
 *     security: []
 *     responses:
 *       200:
 *         description: Reporting service is up (no database probe)
 */
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'reporting-service healthy',
    data: {
      service: 'reporting-service',
      database: 'none',
      env: NODE_ENV,
      upstream: ['extinguisher-service', 'inspection-service'],
    },
    pagination: null,
  });
});

/** Reporting routes — require gateway identity headers */
app.use('/reports', reportRoutes);

/** Service-local Swagger UI */
app.use('/reports/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/reports/docs.json', (req, res) => {
  res.json(swaggerSpec);
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
    data: null,
    pagination: null,
  });
});

app.use(errorHandler);

app.listen(PORT, () => {
  logger.info(`reporting-service listening on port ${PORT}`);
  logger.info(`Swagger UI: http://localhost:${PORT}/reports/docs`);
});

module.exports = app;
