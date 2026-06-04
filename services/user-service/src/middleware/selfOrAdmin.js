/**
 * @file selfOrAdmin.js
 * Authorization helper: allow access when the caller is ADMIN or targets their own id.
 *
 * Used on GET /users/:id and PUT /users/:id after gatewayAuth() has set req.user.
 */

const { AppError, roles } = require('@tzw-ltd/shared');

/**
 * Compares route param id with authenticated user id (string-safe UUID compare).
 * @param {string} paramId
 * @param {string} userId
 * @returns {boolean}
 */
function isSelf(paramId, userId) {
  return String(paramId).toLowerCase() === String(userId).toLowerCase();
}

/**
 * Middleware: continues only if req.user is ADMIN or :id matches req.user.id.
 *
 * @param {string} [paramName='id'] - Route parameter holding the profile UUID
 * @returns {import('express').RequestHandler}
 */
function selfOrAdmin(paramName = 'id') {
  return (req, res, next) => {
    if (!req.user?.id) {
      return next(new AppError('Authentication required', 401));
    }

    const targetId = req.params[paramName];
    if (!targetId) {
      return next(new AppError('User id is required', 400));
    }

    const isAdmin = String(req.user.role).toUpperCase() === roles.ADMIN;
    if (isAdmin || isSelf(targetId, req.user.id)) {
      return next();
    }

    return next(new AppError('You do not have permission to access this profile', 403));
  };
}

module.exports = {
  selfOrAdmin,
  isSelf,
};
