/**
 * @file internalOnly.js
 * Restricts routes to trusted in-cluster callers (Docker backend-network).
 *
 * POST /users/internal is intentionally unauthenticated (no JWT / gateway headers)
 * because auth-service calls it during registration. It must never be exposed on the
 * public internet without the API gateway blocking external access to /internal paths.
 *
 * Checks performed (any failure → 403):
 * 1. Optional `x-internal-secret` matches INTERNAL_SERVICE_SECRET when configured
 * 2. Client IP is private (Docker bridge / loopback ranges)
 * 3. Rejects requests that include Authorization (likely a public client)
 */

const { AppError } = require('@tzw-ltd/shared');
const { INTERNAL_SERVICE_SECRET } = require('../config/env');

/** Header auth-service should send when INTERNAL_SERVICE_SECRET is set. */
const HEADER_INTERNAL_SECRET = 'x-internal-secret';

/**
 * Normalizes Express `req.ip` / socket address for comparison.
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
 * Returns true when the address belongs to Docker/private networks.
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
 * Resolves the best-effort client IP from Express request.
 * @param {import('express').Request} req
 * @returns {string}
 */
function resolveClientIp(req) {
  return normalizeIp(req.ip || req.socket?.remoteAddress || '');
}

/**
 * Middleware factory: allow only internal network service calls.
 * @returns {import('express').RequestHandler}
 */
function internalOnly() {
  return (req, res, next) => {
    if (req.get('authorization')) {
      return next(new AppError('Internal endpoint does not accept Authorization', 403));
    }

    if (INTERNAL_SERVICE_SECRET) {
      const provided = req.get(HEADER_INTERNAL_SECRET);
      if (provided !== INTERNAL_SERVICE_SECRET) {
        return next(new AppError('Invalid internal service credentials', 403));
      }
    }

    const clientIp = resolveClientIp(req);
    if (!isPrivateIp(clientIp)) {
      return next(
        new AppError('This endpoint is only available inside the service mesh', 403)
      );
    }

    return next();
  };
}

module.exports = {
  internalOnly,
  HEADER_INTERNAL_SECRET,
  isPrivateIp,
};
