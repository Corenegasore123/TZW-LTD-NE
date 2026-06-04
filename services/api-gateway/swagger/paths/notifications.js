/**
 * notification-service routes — gateway mount /api/notifications
 */
const {
  op,
  bearerSecurity,
  internalSecurity,
  paginationParams,
  uuidPathParam,
  successResponse,
} = require('../helpers');

const staffListParams = [
  ...paginationParams,
  { name: 'status', in: 'query', schema: { type: 'string' } },
  { name: 'templateName', in: 'query', schema: { type: 'string' } },
];

module.exports = {
  '/api/notifications/unread/count': {
    ...op('get', {
      tags: ['Notifications'],
      summary: 'Unread notification count',
      description: 'Used for sidebar badge. Scoped to signed-in user email.',
      security: bearerSecurity,
      responses: {
        200: {
          description: '{ unreadCount }',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/SuccessEnvelope' },
            },
          },
        },
      },
    }),
  },
  '/api/notifications/read-all': {
    ...op('post', {
      tags: ['Notifications'],
      summary: 'Mark all notifications read for current user',
      security: bearerSecurity,
      responses: { 200: successResponse },
    }),
  },
  '/api/notifications/{id}/read': {
    ...op('post', {
      tags: ['Notifications'],
      summary: 'Mark one notification read',
      security: bearerSecurity,
      parameters: [uuidPathParam('id', 'Notification log UUID')],
      responses: { 200: successResponse },
    }),
  },
  '/api/notifications': {
    ...op('get', {
      tags: ['Notifications'],
      summary: 'In-app notification and email log for current user',
      security: bearerSecurity,
      parameters: staffListParams,
      responses: { 200: successResponse },
    }),
  },
  '/api/notifications/logs': {
    ...op('get', {
      tags: ['Notifications'],
      summary: 'Alias for GET /api/notifications',
      security: bearerSecurity,
      parameters: staffListParams,
      responses: { 200: successResponse },
    }),
  },
  '/api/notifications/send': {
    ...op('post', {
      tags: ['Internal (mesh only)'],
      summary: 'Send templated email immediately',
      description: 'Called by auth-service and peers. Requires x-internal-secret.',
      security: internalSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['recipientEmail', 'templateName'],
              properties: {
                recipientEmail: { type: 'string', format: 'email' },
                templateName: { type: 'string' },
                subject: { type: 'string' },
                templateData: { type: 'object' },
              },
            },
          },
        },
      },
      responses: { 200: successResponse },
    }),
  },
  '/api/notifications/schedule-reminder': {
    ...op('post', {
      tags: ['Internal (mesh only)'],
      summary: 'Queue future email reminder',
      description: 'Processed by notification-service cron. Requires x-internal-secret.',
      security: internalSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['recipientEmail', 'templateName', 'sendAt'],
              properties: {
                recipientEmail: { type: 'string', format: 'email' },
                templateName: { type: 'string' },
                sendAt: { type: 'string', format: 'date-time' },
                subject: { type: 'string' },
                templateData: { type: 'object' },
                reminderType: { type: 'string' },
                userId: { type: 'string', format: 'uuid' },
                extinguisherId: { type: 'string', format: 'uuid' },
                inspectionId: { type: 'string', format: 'uuid' },
              },
            },
          },
        },
      },
      responses: { 201: successResponse },
    }),
  },
};
