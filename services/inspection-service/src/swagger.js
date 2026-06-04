/**
 * @file swagger.js
 * OpenAPI 3 specification and Swagger UI for inspection-service (port 5004).
 */

const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const swaggerDefinition = {
  openapi: '3.0.3',
  info: {
    title: 'FEMS Inspection Service API',
    version: '1.0.0',
    description:
      'Inspection scheduling and maintenance logs (inspection_db). ' +
      'Gateway strips /api and forwards /inspections and /maintenance here. ' +
      'Identity arrives via x-user-id / x-user-role headers.',
  },
  servers: [{ url: 'http://localhost:5004', description: 'Docker / local port' }],
  components: {
    securitySchemes: {
      GatewayHeaders: {
        type: 'apiKey',
        in: 'header',
        name: 'x-user-id',
        description: 'JWT identity forwarded by API gateway',
      },
    },
    schemas: {
      Inspection: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          extinguisherId: { type: 'string', format: 'uuid' },
          inspectorId: { type: 'string', format: 'uuid' },
          scheduledDate: { type: 'string', format: 'date' },
          status: {
            type: 'string',
            enum: ['scheduled', 'completed', 'overdue', 'cancelled'],
          },
          result: {
            type: 'string',
            enum: ['pass', 'fail', 'needs_maintenance', 'needs_attention'],
            nullable: true,
          },
        },
      },
      MaintenanceLog: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          extinguisherId: { type: 'string', format: 'uuid' },
          status: { type: 'string', enum: ['pending', 'in_progress', 'completed'] },
          type: { type: 'string', enum: ['inspection', 'recharge', 'replacement'] },
        },
      },
      SuccessEnvelope: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' },
          data: { type: 'object' },
          pagination: { type: 'object', nullable: true },
        },
      },
    },
  },
  tags: [
    { name: 'Inspections', description: 'Field inspection lifecycle' },
    { name: 'Maintenance', description: 'Maintenance logs and appointments' },
    { name: 'Inspections Internal', description: 'Mesh-only reporting export' },
    { name: 'Maintenance Internal', description: 'Mesh-only reporting export' },
    { name: 'Health', description: 'Liveness probe' },
  ],
};

const swaggerOptions = {
  definition: swaggerDefinition,
  apis: [
    require('path').join(__dirname, 'routes/inspection.routes.js'),
    require('path').join(__dirname, 'routes/maintenance.routes.js'),
    require('path').join(__dirname, 'app.js'),
  ],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

/**
 * Mounts Swagger UI at /api-docs.
 * @param {import('express').Express} app
 */
function mountSwagger(app) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.get('/api-docs.json', (req, res) => {
    res.json(swaggerSpec);
  });
}

module.exports = { mountSwagger, swaggerSpec };
