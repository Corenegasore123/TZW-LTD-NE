/**
 * Outbound HTTP to auth-service for coordinated user deletion.
 */

const { createInternalHttpClient } = require('@tzw-ltd/shared');
const { AUTH_SERVICE_URL, INTERNAL_SERVICE_SECRET } = require('../config/env');

function buildClient(logger) {
  const headers = {};
  if (INTERNAL_SERVICE_SECRET) {
    headers['x-internal-secret'] = INTERNAL_SERVICE_SECRET;
  }
  return createInternalHttpClient({
    baseURL: AUTH_SERVICE_URL,
    serviceName: 'user-service-outbound',
    logger,
    defaultHeaders: headers,
  });
}

/**
 * Removes credentials from auth_db before profile hard-delete.
 * @param {import('winston').Logger} logger
 * @param {string} userId
 */
async function deleteAuthUser(logger, userId) {
  const client = buildClient(logger);
  await client.delete(`/auth/internal/users/${userId}`);
}

module.exports = {
  deleteAuthUser,
};
