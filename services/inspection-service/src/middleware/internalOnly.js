/**
 * @file internalOnly.js
 * Restricts routes to in-cluster callers (reporting-service, notification cron).
 *
 * GET /inspections/internal/all and GET /maintenance/internal/all have no JWT.
 * They must never be reachable from the public internet without network isolation.
 */

const { AppError } = require('@tzw-ltd/shared');
const { INTERNAL_SERVICE_SECRET } = require('../config/env');

const HEADER_INTERNAL_SECRET = 'x-internal-secret';

function normalizeIp(ip) {
  if (!ip) return '';
  let value = String(ip).trim();
  if (value.startsWith('::ffff:')) {
    value = value.slice(7);
  }
  return value;
}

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

    const clientIp = normalizeIp(req.ip || req.socket?.remoteAddress || '');
    if (!isPrivateIp(clientIp)) {
      return next(
        new AppError('This endpoint is only available inside the service mesh', 403)
      );
    }

    return next();
  };
}

module.exports = { internalOnly, HEADER_INTERNAL_SECRET };
