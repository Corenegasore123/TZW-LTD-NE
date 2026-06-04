/**
 * @file authenticate.js
 * Dual-mode authentication: Bearer JWT OR gateway identity headers.
 *
 * Used for GET /auth/me and POST /auth/change-password when called:
 * - Through API Gateway (x-user-id, x-user-role, x-user-email)
 * - Directly with Authorization Bearer (service docs / tests)
 */

const {
  gatewayAuth,
  HEADER_USER_ID,
  HEADER_USER_ROLE,
} = require('@tzw-ltd/shared');
const verifyToken = require('./verifyToken');

/**
 * If gateway already forwarded identity, trust headers; otherwise verify JWT.
 * @type {import('express').RequestHandler}
 */
function authenticate(req, res, next) {
  const hasGatewayHeaders = req.get(HEADER_USER_ID) && req.get(HEADER_USER_ROLE);

  if (hasGatewayHeaders) {
    return gatewayAuth()(req, res, next);
  }

  return verifyToken(req, res, next);
}

module.exports = authenticate;
