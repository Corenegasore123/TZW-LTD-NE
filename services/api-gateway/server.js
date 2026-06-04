/**
 * @file server.js
 * TZW LTD API Gateway entry point — port 5000.
 * Validates JWTs, applies rate limits and security headers, proxies /api/* to microservices.
 */

// Load .env when running outside Docker Compose (optional; Compose injects env_file)
require('dotenv').config();

// Express HTTP framework
const express = require('express');

// Swagger UI static middleware + OpenAPI document renderer
const swaggerUi = require('swagger-ui-express');

// Shared FEMS package: logging, security, rate limit, errors, responses
const {
  createLogger,
  securityMiddleware,
  createRateLimiter,
  errorHandler,
  sendSuccess,
  sendError,
} = require('@tzw-ltd/shared');

// Gateway-local middleware and configuration modules
const { jwtAuth } = require('./middleware/jwtAuth');
const { requestLogger } = require('./middleware/requestLogger');
const { mountProxies } = require('./config/proxy');
const { openApiSpec } = require('./swagger/openapi');

// Listening port — docker-compose sets PORT=5000
const PORT = Number(process.env.PORT) || 5000;

// Node environment label for log context
const NODE_ENV = process.env.NODE_ENV || 'development';

// Winston logger scoped to this process
const logger = createLogger('api-gateway');

// Express application instance
const app = express();

// Disable X-Powered-By fingerprinting on gateway responses
app.disable('x-powered-by');

// Trust first proxy hop (nginx) so req.ip reflects X-Forwarded-For
app.set('trust proxy', 1);

// ---------------------------------------------------------------------------
// Security: Helmet + CORS (from @tzw-ltd/shared — GATEWAY_ORIGIN / CORS_ORIGIN)
// ---------------------------------------------------------------------------
securityMiddleware().forEach((middleware) => {
  app.use(middleware);
});

// ---------------------------------------------------------------------------
// Global rate limit — public entry point only (see RATE_LIMIT_MAX in .env)
// ---------------------------------------------------------------------------
app.use(
  createRateLimiter({
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    max:
      Number(process.env.RATE_LIMIT_MAX) ||
      (NODE_ENV === 'production' ? 400 : 3000),
    message: 'Too many requests, please try again later',
    skipHealth: true,
  })
);

// ---------------------------------------------------------------------------
// Request logging (method, path, status, duration)
// ---------------------------------------------------------------------------
app.use(requestLogger(logger));

// ---------------------------------------------------------------------------
// GET /health — liveness for Docker healthcheck and orchestration
// ---------------------------------------------------------------------------
app.get('/health', (req, res) => {
  return sendSuccess(res, {
    status: 200,
    message: 'API Gateway is healthy',
    data: {
      service: 'api-gateway',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      environment: NODE_ENV,
    },
  });
});

// ---------------------------------------------------------------------------
// GET /api-docs — aggregated Swagger UI (OpenAPI spec from swagger/openapi.js)
// ---------------------------------------------------------------------------
// Raw OpenAPI JSON (registered before JWT so CI/tools can fetch without a token)
app.get('/api-docs.json', (req, res) => {
  res.json(openApiSpec);
});

app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, {
    explorer: true,
    customSiteTitle: 'TZW LTD API Documentation',
    swaggerOptions: {
      persistAuthorization: true,
      tryItOutEnabled: true,
      displayRequestDuration: true,
      defaultModelsExpandDepth: 1,
      docExpansion: 'list',
    },
  })
);

// ---------------------------------------------------------------------------
// JWT authentication — skips public auth POST routes, /health, /api-docs
// ---------------------------------------------------------------------------
app.use(jwtAuth);

// ---------------------------------------------------------------------------
// Reverse proxies to microservices (http-proxy-middleware)
// ---------------------------------------------------------------------------
mountProxies(app);

// ---------------------------------------------------------------------------
// 404 for unmatched routes after proxies
// ---------------------------------------------------------------------------
app.use((req, res) => {
  return sendError(res, {
    status: 404,
    message: 'Route not found',
  });
});

// ---------------------------------------------------------------------------
// Centralized error handler (AppError, proxy failures propagated as errors)
// ---------------------------------------------------------------------------
app.use(errorHandler);

// ---------------------------------------------------------------------------
// Start HTTP server
// ---------------------------------------------------------------------------
app.listen(PORT, () => {
  logger.info(`API Gateway listening on port ${PORT}`, { port: PORT, nodeEnv: NODE_ENV });
});

// Surface uncaught exceptions and unhandled rejections in container logs
process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception', { error: err.message, stack: err.stack });
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection', { reason: String(reason) });
});

module.exports = app;
