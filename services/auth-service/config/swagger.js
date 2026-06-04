/**
 * @file swagger.js
 * OpenAPI 3 specification generator for auth-service Swagger UI.
 *
 * Mounted at GET /auth/docs (service-local). API Gateway aggregates specs at /api-docs.
 */

const swaggerJsdoc = require('swagger-jsdoc');
const { PORT } = require('./env');

/**
 * Root OpenAPI definition — route JSDoc blocks in routes/*.js extend paths.
 */
const swaggerDefinition = {
  openapi: '3.0.3',
  info: {
    title: 'FEMS Auth Service API',
    version: '1.0.0',
    description:
      'Authentication and credential management for TZW LTD Fire Extinguisher Management System. ' +
      'Gateway exposes these routes under `/api/auth/*` and forwards to `/auth/*` on this service.',
    contact: { name: 'TZW LTD Engineering' },
  },
  servers: [
    {
      url: `http://localhost:${PORT}`,
      description: 'Direct service (Docker / local)',
    },
    {
      url: 'http://localhost:5000/api',
      description: 'Via API Gateway (browser clients)',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Access token from POST /auth/login or /auth/refresh-token',
      },
    },
    schemas: {
      ApiEnvelope: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Success' },
          data: { type: 'object', nullable: true },
          pagination: { type: 'object', nullable: true },
        },
      },
      AuthUser: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          phone: { type: 'string', nullable: true },
          role: { type: 'string', enum: ['ADMIN', 'INSPECTOR', 'USER'] },
          isActive: { type: 'boolean' },
          isVerified: { type: 'boolean' },
          lastLogin: { type: 'string', format: 'date-time', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          data: { type: 'object', nullable: true },
          errors: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                field: { type: 'string' },
                message: { type: 'string' },
              },
            },
          },
        },
      },
    },
  },
  tags: [
    { name: 'Health', description: 'Service liveness' },
    { name: 'Auth', description: 'Registration, login, tokens, password flows' },
  ],
};

/**
 * Compiled OpenAPI document from JSDoc annotations.
 */
const swaggerSpec = swaggerJsdoc({
  definition: swaggerDefinition,
  apis: [
    require('path').resolve(__dirname, '../routes/*.js'),
    require('path').resolve(__dirname, '../server.js'),
  ],
});

module.exports = { swaggerDefinition, swaggerSpec };
