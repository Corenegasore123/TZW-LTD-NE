/**
 * @file audit.controller.js
 * Proxies notification logs as audit events for the admin UI.
 */

const { createInternalHttpClient, sendSuccess } = require('@tzw-ltd/shared');
const { NOTIFICATION_SERVICE_URL, INTERNAL_SERVICE_SECRET } = require('../config/env');

/** GET /auth/audit-logs */
async function list(req, res) {
  const headers = {};
  if (INTERNAL_SERVICE_SECRET) {
    headers['x-internal-secret'] = INTERNAL_SERVICE_SECRET;
  }

  const client = createInternalHttpClient({
    baseURL: NOTIFICATION_SERVICE_URL,
    serviceName: 'auth-service-audit',
    logger: req.app.locals.logger,
    defaultHeaders: headers,
  });

  const response = await client.get('/internal/logs', {
    params: { limit: req.query.limit || 50, page: req.query.page || 1 },
  });

  const logs = response.data?.data?.logs || [];
  const auditRows = logs.map((log) => ({
    id: log.id,
    action: log.templateName || 'notification',
    user: { email: log.recipientEmail, fullName: log.recipientEmail },
    entity: log.subject,
    createdAt: log.createdAt,
  }));

  return sendSuccess(res, {
    message: 'Audit logs',
    data: { logs: auditRows },
    pagination: response.data?.pagination || null,
  });
}

module.exports = {
  list,
};
