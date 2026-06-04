/**
 * Notification-service internal routes (direct port 5006, not proxied by gateway).
 */
const {
  op,
  internalSecurity,
  paginationParams,
  successResponse,
} = require('../helpers');

const NOTIFICATION_SERVER = [{ url: 'http://localhost:5006', description: 'notification-service direct' }];

module.exports = {
  '/internal/templates': {
    ...op('get', {
      tags: ['Internal (mesh only)'],
      summary: 'List email templates',
      description: 'Direct notification-service only. Requires x-internal-secret header.',
      security: internalSecurity,
      servers: NOTIFICATION_SERVER,
      responses: { 200: successResponse },
    }),
  },
  '/internal/logs': {
    ...op('get', {
      tags: ['Internal (mesh only)'],
      summary: 'Paginated delivery logs (all recipients)',
      description: 'Used by auth-service audit proxy. Direct :5006 only.',
      security: internalSecurity,
      servers: NOTIFICATION_SERVER,
      parameters: [
        ...paginationParams,
        { name: 'status', in: 'query', schema: { type: 'string' } },
        { name: 'templateName', in: 'query', schema: { type: 'string' } },
      ],
      responses: { 200: successResponse },
    }),
  },
  '/internal/cron/daily-reminders': {
    ...op('post', {
      tags: ['Internal (mesh only)'],
      summary: 'Trigger daily reminder batch manually',
      description: 'Runs the same job as the 08:00 cron. Direct :5006 only.',
      security: internalSecurity,
      servers: NOTIFICATION_SERVER,
      responses: { 200: successResponse },
    }),
  },
};
