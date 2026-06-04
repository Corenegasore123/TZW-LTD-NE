/**
 * @file swagger.js
 * OpenAPI 3 specification for reporting-service (swagger-jsdoc).
 *
 * Served at GET /reports/docs. Gateway public path: /api/reports/docs (if proxied).
 */

const swaggerJsdoc = require('swagger-jsdoc');
const { PORT } = require('./env');

const swaggerDefinition = {
  openapi: '3.0.3',
  info: {
    title: 'FEMS Reporting Service API',
    version: '1.0.0',
    description:
      'Stateless reporting microservice (port 5005). Aggregates data via HTTP from ' +
      'extinguisher-service and inspection-service internal endpoints. No database.',
    contact: { name: 'TZW LTD Engineering' },
  },
  servers: [
    {
      url: `http://localhost:${PORT}`,
      description: 'Direct service (Docker / local)',
    },
    {
      url: 'http://localhost:5000/api',
      description: 'Via API Gateway',
    },
  ],
  tags: [{ name: 'Reports', description: 'Aggregated analytics and exports' }],
  components: {
    securitySchemes: {
      gatewayHeaders: {
        type: 'apiKey',
        in: 'header',
        name: 'x-user-id',
        description:
          'Trust headers set by API gateway after JWT validation (x-user-id, x-user-role, x-user-email)',
      },
    },
    schemas: {
      ApiEnvelope: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' },
          data: { type: 'object', nullable: true },
          pagination: { type: 'object', nullable: true },
        },
      },
    },
  },
  security: [{ gatewayHeaders: [] }],
};

const options = {
  definition: swaggerDefinition,
  apis: ['./routes/*.js', './server.js'],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = { swaggerSpec };
