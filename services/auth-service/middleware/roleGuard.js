/**
 * @file roleGuard.js
 * Role-based authorization middleware (local copy for auth-service).
 *
 * Must run after verifyToken or authenticate so req.user.role is set.
 *
 * Flow:
 * 1. Ensure req.user.role exists (401 if missing)
 * 2. Normalize allowed roles and user role to uppercase
 * 3. Return 403 when role not in allowed list
 */

const { AppError } = require('@tzw-ltd/shared');

/**
 * Returns middleware restricting access to specific roles.
 *
 * @param {string[]} allowedRoles - e.g. ['ADMIN'] from @tzw-ltd/shared roles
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

module.exports = roleGuard;
