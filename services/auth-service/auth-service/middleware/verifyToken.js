/**
 * @file verifyToken.js
 * JWT access-token verification middleware (local copy for auth-service).
 *
 * Flow:
 * 1. Read `Authorization: Bearer <accessToken>` header
 * 2. Reject missing/malformed header with 401
 * 3. Verify signature and expiry with JWT_ACCESS_SECRET
 * 4. Attach decoded claims to req.user for controllers and roleGuard
 *
 * Downstream services behind the gateway typically use gatewayAuth instead;
 * this middleware serves direct Bearer access and change-password/me routes.
 */

const jwt = require('jsonwebtoken');
const { AppError } = require('@tzw-ltd/shared');
const { JWT_ACCESS_SECRET } = require('../config/env');

/**
 * Express middleware — validates Bearer access JWT.
 * @type {import('express').RequestHandler}
 */
function verifyToken(req, res, next) {
  const authHeader = req.get('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Access token required', 401));
  }

  const token = authHeader.slice(7).trim();

  if (!token) {
    return next(new AppError('Access token required', 401));
  }

  try {
    /**
     * jwt.verify throws on tampering, wrong secret, or expiry — mapped to 401 by errorHandler.
     */
    const decoded = jwt.verify(token, JWT_ACCESS_SECRET);

    req.user = {
      id: String(decoded.sub || decoded.id),
      email: decoded.email ? String(decoded.email) : null,
      role: String(decoded.role || '').toUpperCase(),
      firstName: decoded.firstName || null,
      lastName: decoded.lastName || null,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = verifyToken;
