/**
 * @file security.js
 * Helmet + CORS configuration for FEMS microservices.
 *
 * CORS is restricted to the API gateway / frontend origin so browser clients
 * talk only to the gateway while services stay on internal URLs.
 */

const helmet = require('helmet');
const cors = require('cors');

/**
 * Default allowed browser origin: Vite dev server or configured gateway URL.
 * Override via `GATEWAY_ORIGIN` or `CORS_ORIGIN` in each service `.env`.
 */
const DEFAULT_ORIGIN = process.env.CORS_ORIGIN || process.env.GATEWAY_ORIGIN || 'http://localhost:5173';

/**
 * Returns Helmet middleware with sensible API defaults.
 *
 * @param {object} [options] - Forwarded to `helmet()`; common overrides documented
 * @param {boolean} [options.contentSecurityPolicy] - Set false if serving mixed HTML
 * @param {boolean} [options.crossOriginEmbedderPolicy] - Often false for JSON APIs
 * @returns {import('express').RequestHandler}
 */
function createHelmetMiddleware(options = {}) {
  return helmet({
    contentSecurityPolicy: options.contentSecurityPolicy ?? false,
    crossOriginEmbedderPolicy: options.crossOriginEmbedderPolicy ?? false,
    ...options,
  });
}

/**
 * Returns CORS middleware allowing only the gateway / frontend origin.
 *
 * @param {object} [options]
 * @param {string|string[]} [options.origin] - Allowed Origin header value(s)
 * @param {boolean} [options.credentials=true] - Allow cookies / Authorization from browser
 * @param {string[]} [options.methods=['GET','POST','PUT','PATCH','DELETE','OPTIONS']]
 * @param {string[]} [options.allowedHeaders] - Extra headers beyond defaults
 * @returns {import('express').RequestHandler}
 */
function createCorsMiddleware(options = {}) {
  const origin = options.origin ?? DEFAULT_ORIGIN;
  const credentials = options.credentials !== false;

  const defaultAllowedHeaders = [
    'Content-Type',
    'Authorization',
    'x-user-id',
    'x-user-role',
    'x-user-email',
  ];

  const allowedHeaders = options.allowedHeaders
    ? [...new Set([...defaultAllowedHeaders, ...options.allowedHeaders])]
    : defaultAllowedHeaders;

  return cors({
    origin,
    credentials,
    methods: options.methods ?? ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders,
    exposedHeaders: options.exposedHeaders,
    maxAge: options.maxAge,
  });
}

/**
 * Convenience: apply helmet then cors (typical `app.use` order).
 *
 * @param {object} [options]
 * @param {object} [options.helmet] - Options for createHelmetMiddleware
 * @param {object} [options.cors] - Options for createCorsMiddleware
 * @returns {import('express').RequestHandler[]}
 */
function securityMiddleware(options = {}) {
  return [createHelmetMiddleware(options.helmet), createCorsMiddleware(options.cors)];
}

module.exports = {
  DEFAULT_ORIGIN,
  createHelmetMiddleware,
  createCorsMiddleware,
  securityMiddleware,
};
