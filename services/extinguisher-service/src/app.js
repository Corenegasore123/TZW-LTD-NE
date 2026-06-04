/**
 * @file app.js
 * Express application factory for extinguisher-service (middleware + routes).
 *
 * Does not listen on a port — see server.js for startup, DB connection, and cron.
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

const SERVICE_NAME = 'extinguisher-service';
const log = createLogger(SERVICE_NAME);

/**
 * Builds and configures the Express app.
 * @returns {import('express').Express}
 */
function createApp() {
  const app = express();

  /** Trust X-Forwarded-* from gateway/nginx when resolving client IPs for internalOnly */
  app.set('trust proxy', 1);

  app.locals.logger = log;

  app.use(createHelmetMiddleware());
  app.use(createCorsMiddleware({ origin: CORS_ORIGIN }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use(createRateLimiter(SERVICE_MESH_RATE_LIMIT));

  /** Liveness probe for Docker healthcheck */
  app.get('/health', (req, res) => {
    res.status(200).json({
      success: true,
      message: 'extinguisher-service is healthy',
      data: { service: SERVICE_NAME, env: NODE_ENV },
    });
  });

  mountSwagger(app);
  app.use(routes);

  /** Centralized error envelope — must be last */
  app.use(errorHandler);

  return app;
}

module.exports = { createApp, log };
