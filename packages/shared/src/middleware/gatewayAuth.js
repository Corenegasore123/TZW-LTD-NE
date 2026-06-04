/**
 * @file gatewayAuth.js
 * Trust-based authentication for microservices behind the API gateway.
 *
 * The gateway validates JWTs and forwards identity as HTTP headers:
 * - `x-user-id`   — UUID or numeric user primary key (string)
 * - `x-user-role` — One of ADMIN | INSPECTOR | USER (see constants/roles.js)
 * - `x-user-email`— Authenticated user's email
 *
 * Downstream services MUST NOT accept these headers from the public internet;
 * only the gateway should sit in front. In Docker Compose, services bind to
 * internal networks and are not exposed without the gateway.
 */

const { AppError } = require('../utils/errors');

/** Header names the gateway sets after JWT verification. */
const HEADER_USER_ID = 'x-user-id';
const HEADER_USER_ROLE = 'x-user-role';
const HEADER_USER_EMAIL = 'x-user-email';

/**
 * Express middleware: reads gateway identity headers and attaches `req.user`.
 *
 * @param {object} [options]
 * @param {boolean} [options.required=true] - When true, missing id/role yields 401
 * @returns {import('express').RequestHandler}
 */
function gatewayAuth(options = {}) {
  const required = options.required !== false;

  return (req, res, next) => {
    const id = req.get(HEADER_USER_ID);
    const role = req.get(HEADER_USER_ROLE);
    const email = req.get(HEADER_USER_EMAIL);

    if (!id || !role) {
      if (required) {
        return next(new AppError('Authentication required', 401));
      }
      req.user = null;
      return next();
    }

    /**
     * Normalized user object consumed by roleGuard and route handlers.
     * Property names are camelCase for JavaScript ergonomics.
     */
    req.user = {
      id: String(id),
      role: String(role).toUpperCase(),
      email: email ? String(email) : null,
    };

    return next();
  };
}

module.exports = {
  HEADER_USER_ID,
  HEADER_USER_ROLE,
  HEADER_USER_EMAIL,
  gatewayAuth,
};
