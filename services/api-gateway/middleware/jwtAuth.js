/**
 * @file jwtAuth.js
 * Gateway JWT middleware — validates `Authorization: Bearer` access tokens and
 * attaches `req.user` for downstream header injection in proxy `onProxyReq`.
 */

// jsonwebtoken — verify access tokens signed by auth-service with JWT_ACCESS_SECRET
const jwt = require('jsonwebtoken');

// Shared FEMS utilities: operational errors, gateway header names, JSON error envelope
const {
  sendError,
  HEADER_USER_ID,
  HEADER_USER_ROLE,
  HEADER_USER_EMAIL,
} = require('@tzw-ltd/shared');

/** Symmetric secret; must match auth-service signing key (see .env JWT_ACCESS_SECRET). */
const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET;

/**
 * Public auth routes (POST only) that skip Bearer validation per gateway spec.
 * Paths are matched against `req.path` (no query string).
 * @type {readonly { method: string, path: string }[]}
 */
const PUBLIC_AUTH_ROUTES = Object.freeze([
  { method: 'POST', path: '/api/auth/login' },
  // Second step of two-factor login — caller has no access token yet
  { method: 'POST', path: '/api/auth/verify-login-otp' },
  { method: 'POST', path: '/api/auth/register' },
  { method: 'POST', path: '/api/auth/forgot-password' },
  { method: 'POST', path: '/api/auth/reset-password' },
  // Refresh uses httpOnly cookie; must bypass gateway JWT so expired access tokens can rotate
  { method: 'POST', path: '/api/auth/refresh-token' },
]);

/**
 * Routes that never require JWT (health, docs, CORS preflight).
 * @type {readonly string[]}
 */
const PUBLIC_PATH_PREFIXES = Object.freeze(['/health', '/api-docs', '/api-docs.json']);

/**
 * Returns true when the incoming request is exempt from JWT validation.
 *
 * @param {import('express').Request} req
 * @returns {boolean}
 */
function isPublicRequest(req) {
  // HTTP OPTIONS is used for CORS preflight — must pass through without a token
  if (req.method === 'OPTIONS') {
    return true;
  }

  // Health and Swagger UI are exposed without authentication
  const path = req.path || '';
  if (PUBLIC_PATH_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
    return true;
  }

  // Spec-defined unauthenticated auth endpoints (POST only)
  return PUBLIC_AUTH_ROUTES.some(
    (route) => route.method === req.method && route.path === path
  );
}

/**
 * Normalizes JWT payload fields into gateway `req.user` shape.
 *
 * @param {object} decoded — Verified JWT payload from auth-service
 * @returns {{ id: string, role: string, email: string|null }}
 */
function mapClaimsToUser(decoded) {
  // Auth service may use `sub`, `id`, or `userId` for the primary key claim
  const id = decoded.sub ?? decoded.id ?? decoded.userId;
  // Role claim is required for downstream roleGuard
  const role = decoded.role;
  // Email is optional but forwarded when present
  const email = decoded.email ?? null;

  return {
    id: id != null ? String(id) : '',
    role: role != null ? String(role).toUpperCase() : '',
    email: email != null ? String(email) : null,
  };
}

/**
 * Express middleware: validate Bearer JWT except on public routes listed above.
 * On success sets `req.user`; proxy layer copies identity to x-user-* headers.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function jwtAuth(req, res, next) {
  // Skip validation for health, docs, OPTIONS, and public auth POST routes
  if (isPublicRequest(req)) {
    return next();
  }

  // Reject misconfiguration early so tokens are not silently accepted with a weak secret
  if (!JWT_ACCESS_SECRET || JWT_ACCESS_SECRET.length < 16) {
    return sendError(res, {
      status: 500,
      message: 'Gateway JWT configuration is invalid',
    });
  }

  // Extract Authorization header (case-insensitive per HTTP spec)
  const authHeader = req.get('authorization') || req.get('Authorization') || '';
  // Expect scheme "Bearer" followed by the raw JWT string
  const [scheme, token] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return sendError(res, {
      status: 401,
      message: 'Authentication required',
    });
  }

  try {
    // Verify signature and expiry; throws JsonWebTokenError / TokenExpiredError on failure
    const decoded = jwt.verify(token, JWT_ACCESS_SECRET);
    const user = mapClaimsToUser(decoded);

    if (!user.id || !user.role) {
      return sendError(res, {
        status: 401,
        message: 'Invalid token payload',
      });
    }

    // Consumed by config/proxy.js onProxyReq to set downstream trust headers
    req.user = user;

    // Mirror headers on the incoming request for logging and local handlers
    req.headers[HEADER_USER_ID] = user.id;
    req.headers[HEADER_USER_ROLE] = user.role;
    if (user.email) {
      req.headers[HEADER_USER_EMAIL] = user.email;
    }

    return next();
  } catch (err) {
    // Distinguish expiry from malformed tokens for clearer client messages
    const message =
      err.name === 'TokenExpiredError'
        ? 'Access token expired'
        : 'Invalid or expired token';

    return sendError(res, {
      status: 401,
      message,
    });
  }
}

module.exports = {
  jwtAuth,
  isPublicRequest,
  PUBLIC_AUTH_ROUTES,
  PUBLIC_PATH_PREFIXES,
};
