/**
 * @file roleGuard.js
 * Authorization middleware: restricts routes to one or more roles.
 *
 * Must run after `gatewayAuth` so `req.user.role` is populated.
 *
 * @example
 * const { ADMIN, INSPECTOR } = require('@tzw-ltd/shared').roles;
 * router.delete('/:id', gatewayAuth(), roleGuard([ADMIN]), controller.remove);
 */

const { AppError } = require('../utils/errors');

/**
 * Returns middleware that allows the request only if `req.user.role` is in `allowedRoles`.
 *
 * @param {string[]} allowedRoles - Role constants from `constants/roles.js` (case-insensitive match)
 * @returns {import('express').RequestHandler}
 */
function roleGuard(allowedRoles) {
  if (!Array.isArray(allowedRoles) || allowedRoles.length === 0) {
    throw new Error('roleGuard requires a non-empty allowedRoles array');
  }

  const normalized = allowedRoles.map((r) => String(r).toUpperCase());

  return (req, res, next) => {
    if (!req.user?.role) {
      return next(new AppError('Authentication required', 401));
    }

    const userRole = String(req.user.role).toUpperCase();

    if (!normalized.includes(userRole)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }

    return next();
  };
}

module.exports = {
  roleGuard,
};
