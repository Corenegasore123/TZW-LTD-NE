/**
 * @file rateLimit.js
 * Factory around `express-rate-limit` with FEMS-friendly defaults.
 *
 * Apply stricter limits on auth routes (login, OTP) at the gateway;
 * per-service limits can protect expensive report/export endpoints.
 */

const rateLimit = require('express-rate-limit');
const { HEADER_USER_ID, HEADER_USER_ROLE } = require('./gatewayAuth');

/** Default window length in milliseconds (15 minutes). */
const DEFAULT_WINDOW_MS = 15 * 60 * 1000;

/** Default max requests per window per IP in production. */
const DEFAULT_MAX = 100;

/** Default max requests per window per IP in non-production. */
const DEFAULT_MAX_DEV = 3000;

/**
 * @param {string} ip
 * @returns {string}
 */
function normalizeIp(ip) {
  if (!ip) return '';
  let value = String(ip).trim();
  if (value.startsWith('::ffff:')) {
    value = value.slice(7);
  }
  return value;
}

/**
 * @param {import('express').Request} req
 * @returns {string}
 */
function resolveClientIp(req) {
  return normalizeIp(req.ip || req.socket?.remoteAddress || '');
}

/**
 * @param {string} ip
 * @returns {boolean}
 */
function isPrivateIp(ip) {
  const value = normalizeIp(ip);
  if (!value) return false;
  if (value === '127.0.0.1' || value === '::1') return true;
  if (value.startsWith('10.')) return true;
  if (value.startsWith('192.168.')) return true;
  const parts = value.split('.').map(Number);
  if (parts.length === 4 && parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) {
    return true;
  }
  return false;
}

/**
 * Shared skip rules for service-level limiters behind the API gateway.
 * @param {import('express').Request} req
 * @param {object} options
 * @returns {boolean}
 */
function shouldSkipRateLimit(req, options) {
  const path = req.path || req.url || '';

  if (options.skipHealth !== false && (path === '/health' || path.startsWith('/health/'))) {
    return true;
  }

  if (
    options.skipGatewayAuthenticated &&
    req.get(HEADER_USER_ID) &&
    req.get(HEADER_USER_ROLE)
  ) {
    return true;
  }

  if (options.skipPrivateIp && isPrivateIp(resolveClientIp(req))) {
    return true;
  }

  if (typeof options.skip === 'function' && options.skip(req)) {
    return true;
  }

  return false;
}

/**
 * Creates an Express rate limiter middleware instance.
 *
 * @param {object} [options] - Passed through to express-rate-limit; documented keys below
 * @param {number} [options.windowMs=900000] - Time window for counting requests
 * @param {number} [options.max=100] - Max requests allowed per window per client
 * @param {string} [options.message='Too many requests, please try again later'] - Message in JSON body
 * @param {boolean} [options.standardHeaders=true] - Send `RateLimit-*` headers (draft spec)
 * @param {boolean} [options.legacyHeaders=false] - Disable `X-RateLimit-*` headers
 * @param {(req: import('express').Request) => string} [options.keyGenerator] - Custom client key (default: IP)
 * @param {import('express').RequestHandler} [options.handler] - Custom 429 handler
 * @param {boolean} [options.skipHealth=true] - Do not count GET /health (Docker probes)
 * @param {boolean} [options.skipGatewayAuthenticated=false] - Skip when gateway forwarded x-user-* headers
 * @param {boolean} [options.skipPrivateIp=false] - Skip in-cluster callers on private networks
 * @param {(req: import('express').Request) => boolean} [options.skip] - Additional skip predicate
 * @returns {import('express').RequestHandler}
 */
function createRateLimiter(options = {}) {
  const isProd = process.env.NODE_ENV === 'production';
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const max =
    options.max ??
    (isProd ? DEFAULT_MAX : Number(process.env.RATE_LIMIT_MAX) || DEFAULT_MAX_DEV);
  const message = options.message ?? 'Too many requests, please try again later';

  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      message,
      data: null,
      pagination: null,
    },
    standardHeaders: options.standardHeaders ?? true,
    legacyHeaders: options.legacyHeaders ?? false,
    keyGenerator: options.keyGenerator,
    handler: options.handler,
    skip: (req, res) => shouldSkipRateLimit(req, options),
    skipSuccessfulRequests: options.skipSuccessfulRequests,
    skipFailedRequests: options.skipFailedRequests,
  });
}

/** Preset for microservices behind the gateway — avoid double-limiting UI traffic. */
const SERVICE_MESH_RATE_LIMIT = Object.freeze({
  windowMs: 60_000,
  max: 500,
  skipHealth: true,
  skipGatewayAuthenticated: true,
  skipPrivateIp: true,
});

module.exports = {
  DEFAULT_WINDOW_MS,
  DEFAULT_MAX,
  DEFAULT_MAX_DEV,
  SERVICE_MESH_RATE_LIMIT,
  isPrivateIp,
  resolveClientIp,
  createRateLimiter,
};
