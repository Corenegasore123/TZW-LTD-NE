/**
 * user-service routes — gateway mount /api/users → user-service /users/*
 */
const {
  op,
  bearerSecurity,
  internalSecurity,
  paginationParams,
  uuidPathParam,
  successResponse,
} = require('../helpers');

module.exports = {
  '/api/users/internal/all': {
    ...op('get', {
      tags: ['Internal (mesh only)'],
      summary: 'Export all user profiles',
      description: 'Used by reporting-service. Requires x-internal-secret.',
      security: internalSecurity,
      responses: { 200: successResponse },
    }),
  },
  '/api/users/internal': {
    ...op('post', {
      tags: ['Internal (mesh only)'],
      summary: 'Create profile during registration',
      description: 'Called by auth-service after register. Requires x-internal-secret.',
      security: internalSecurity,
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['id', 'email', 'fullName', 'role'],
              properties: {
                id: { type: 'string', format: 'uuid' },
                email: { type: 'string', format: 'email' },
                fullName: { type: 'string' },
                role: { type: 'string', enum: ['ADMIN', 'INSPECTOR', 'USER'] },
                phone: { type: 'string' },
              },
            },
          },
        },
      },
      responses: { 201: successResponse },
    }),
  },
  '/api/users/me': {
    ...op('get', {
      tags: ['Users'],
      summary: 'Current user profile',
      security: bearerSecurity,
      responses: { 200: successResponse },
    }),
  },
  '/api/users': {
    ...op('get', {
      tags: ['Users'],
      summary: 'List user profiles (paginated)',
      description: 'Requires role ADMIN.',
      security: bearerSecurity,
      parameters: [
        ...paginationParams,
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'role', in: 'query', schema: { type: 'string', enum: ['ADMIN', 'INSPECTOR', 'USER'] } },
      ],
      responses: { 200: successResponse },
    }),
  },
  '/api/users/{id}/promote-inspector': {
    ...op('post', {
      tags: ['Users'],
      summary: 'Promote USER to INSPECTOR',
      description: 'Requires role ADMIN.',
      security: bearerSecurity,
      parameters: [uuidPathParam('id')],
      responses: { 200: successResponse },
    }),
  },
  '/api/users/{id}/deactivate': {
    ...op('post', {
      tags: ['Users'],
      summary: 'Deactivate user account',
      description: 'Requires role ADMIN.',
      security: bearerSecurity,
      parameters: [uuidPathParam('id')],
      responses: { 200: successResponse },
    }),
  },
  '/api/users/{id}/activate': {
    ...op('post', {
      tags: ['Users'],
      summary: 'Reactivate user account',
      description: 'Requires role ADMIN.',
      security: bearerSecurity,
      parameters: [uuidPathParam('id')],
      responses: { 200: successResponse },
    }),
  },
  '/api/users/{id}': {
    get: {
      tags: ['Users'],
      summary: 'Get profile by UUID',
      description: 'ADMIN or self only.',
      security: bearerSecurity,
      parameters: [uuidPathParam('id')],
      responses: { 200: successResponse, 404: { description: 'Not found' } },
    },
    put: {
      tags: ['Users'],
      summary: 'Update profile',
      description: 'ADMIN or self. Role/email changes require ADMIN.',
      security: bearerSecurity,
      parameters: [uuidPathParam('id')],
      requestBody: {
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                fullName: { type: 'string' },
                phone: { type: 'string' },
                email: { type: 'string', format: 'email' },
              },
            },
          },
        },
      },
      responses: { 200: successResponse },
    },
    delete: {
      tags: ['Users'],
      summary: 'Permanently delete user',
      description: 'Requires role ADMIN. Removes profile and auth credentials.',
      security: bearerSecurity,
      parameters: [uuidPathParam('id')],
      responses: { 200: successResponse },
    },
  },
};
