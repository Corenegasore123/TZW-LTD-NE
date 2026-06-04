/**
 * @file swagger.js
 * OpenAPI 3 specification and Swagger UI setup for extinguisher-service.
 *
 * Served at GET /api-docs when running standalone on port 5003.
 */

const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const {
  EXTINGUISHER_TYPES,
  EXTINGUISHER_STATUSES,
} = require('./constants/extinguisherEnums');

/** Base OpenAPI document for extinguisher-service. */
const swaggerDefinition = {
  openapi: '3.0.3',
  info: {
    title: 'FEMS Extinguisher Service API',
    version: '1.0.0',
    description:
      'Extinguisher inventory microservice (port 5003, database extinguisher_db). ' +
      'Identity is provided by the API gateway via x-user-id / x-user-role headers.',
  },
  servers: [{ url: 'http://localhost:5003', description: 'Local / Docker mapped port' }],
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
      Extinguisher: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          serialNumber: { type: 'string' },
          productCode: { type: 'string', nullable: true },
          location: { type: 'string' },
          storageLocation: { type: 'string' },
          building: { type: 'string', nullable: true },
          floor: { type: 'string', nullable: true },
          type: { type: 'string', enum: [...EXTINGUISHER_TYPES] },
          size: { type: 'string', nullable: true },
          capacity: { type: 'string', nullable: true },
          manufacturerName: { type: 'string', nullable: true },
          installationDate: { type: 'string', format: 'date', nullable: true },
          lastInspectionDate: { type: 'string', format: 'date', nullable: true },
          nextInspectionDate: { type: 'string', format: 'date', nullable: true },
          expiryDate: { type: 'string', format: 'date' },
          status: { type: 'string', enum: [...EXTINGUISHER_STATUSES] },
          stockQty: { type: 'integer' },
          price: { type: 'number', nullable: true },
          isInventory: { type: 'boolean' },
          customerId: { type: 'string', format: 'uuid', nullable: true },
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
    '/extinguishers': {
      get: {
        summary: 'List extinguishers (paginated)',
        tags: ['Extinguishers'],
        security: [{ GatewayHeaders: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer' } },
          { name: 'limit', in: 'query', schema: { type: 'integer' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'inventoryOnly', in: 'query', schema: { type: 'boolean' } },
        ],
        responses: { 200: { description: 'Extinguisher list' } },
      },
      post: {
        summary: 'Create extinguisher (admin/inspector)',
        tags: ['Extinguishers'],
        security: [{ GatewayHeaders: [] }],
        responses: { 201: { description: 'Created' } },
      },
    },
    '/extinguishers/expired': {
      get: {
        summary: 'List expired extinguishers',
        tags: ['Extinguishers'],
        security: [{ GatewayHeaders: [] }],
        responses: { 200: { description: 'Expired list' } },
      },
    },
    '/extinguishers/expiring-soon': {
      get: {
        summary: 'List extinguishers expiring within 30 days',
        tags: ['Extinguishers'],
        security: [{ GatewayHeaders: [] }],
        responses: { 200: { description: 'Expiring soon list' } },
      },
    },
    '/extinguishers/internal/all': {
      get: {
        summary: 'All extinguishers (internal — reporting-service)',
        tags: ['Internal'],
        description: 'No JWT. Docker private network only.',
        responses: { 200: { description: 'Full dump' } },
      },
    },
    '/extinguishers/{id}': {
      get: {
        summary: 'Get extinguisher by id',
        tags: ['Extinguishers'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Extinguisher' }, 404: { description: 'Not found' } },
      },
      put: {
        summary: 'Update extinguisher',
        tags: ['Extinguishers'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Updated' } },
      },
      delete: {
        summary: 'Soft-delete extinguisher (admin)',
        tags: ['Extinguishers'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Deleted' } },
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
