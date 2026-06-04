/**
 * @file swagger.js
 * OpenAPI 3 specification and Swagger UI setup for user-service.
 *
 * Served at GET /api-docs when running standalone; API gateway may aggregate specs.
 */

const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

/** Base OpenAPI document — path-level docs are inline in user.routes via JSDoc if extended later. */
const swaggerDefinition = {
  openapi: '3.0.3',
  info: {
    title: 'FEMS User Service API',
    version: '1.0.0',
    description:
      'User profile microservice (port 5002, database user_db). ' +
      'Identity is provided by the API gateway via x-user-id / x-user-role headers.',
  },
  servers: [{ url: 'http://localhost:5002', description: 'Local / Docker mapped port' }],
  components: {
    securitySchemes: {
      GatewayHeaders: {
        type: 'apiKey',
        in: 'header',
        name: 'x-user-id',
        description: 'Gateway forwards JWT identity as x-user-id, x-user-role, x-user-email',
      },
    },
    schemas: {
      UserProfile: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          fullName: { type: 'string' },
          phone: { type: 'string', nullable: true },
          role: { type: 'string', enum: ['ADMIN', 'INSPECTOR', 'USER'] },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          deletedAt: { type: 'string', format: 'date-time', nullable: true },
        },
      },
      SuccessEnvelope: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { type: 'object' },
          pagination: { type: 'object', nullable: true },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Health check',
        tags: ['System'],
        responses: { 200: { description: 'Service is up' } },
      },
    },
    '/users': {
      get: {
        summary: 'List user profiles (admin)',
        tags: ['Users'],
        security: [{ GatewayHeaders: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer' } },
          { name: 'limit', in: 'query', schema: { type: 'integer' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'role', in: 'query', schema: { type: 'string', enum: ['ADMIN', 'INSPECTOR', 'USER'] } },
        ],
        responses: {
          200: {
            description: 'Paginated profiles',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/SuccessEnvelope' },
              },
            },
          },
        },
      },
    },
    '/users/me': {
      get: {
        summary: 'Get current user profile',
        tags: ['Users'],
        security: [{ GatewayHeaders: [] }],
        responses: { 200: { description: 'Profile for x-user-id' } },
      },
    },
    '/users/{id}': {
      get: {
        summary: 'Get profile by id (admin or self)',
        tags: ['Users'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Profile' }, 404: { description: 'Not found' } },
      },
      put: {
        summary: 'Update profile (admin or self)',
        tags: ['Users'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  fullName: { type: 'string' },
                  phone: { type: 'string' },
                  role: { type: 'string' },
                  email: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Updated profile' } },
      },
      delete: {
        summary: 'Soft-delete profile (admin)',
        tags: ['Users'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Deleted' } },
      },
    },
    '/users/internal': {
      post: {
        summary: 'Create profile (internal — auth register)',
        tags: ['Internal'],
        description: 'No JWT. Callable only from Docker private network / internal secret.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['id', 'email', 'fullName'],
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  email: { type: 'string' },
                  fullName: { type: 'string' },
                  phone: { type: 'string' },
                  role: { type: 'string', enum: ['ADMIN', 'INSPECTOR', 'USER'] },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Created' }, 409: { description: 'Already exists' } },
      },
    },
  },
};

const options = {
  definition: swaggerDefinition,
  apis: [],
};

const spec = swaggerJsdoc(options);

/**
 * Mounts Swagger UI on an Express app.
 * @param {import('express').Express} app
 */
function mountSwagger(app) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(spec, { explorer: true }));
  app.get('/api-docs.json', (req, res) => res.json(spec));
}

module.exports = { mountSwagger, spec };
