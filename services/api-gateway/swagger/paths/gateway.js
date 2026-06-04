/**
 * Gateway-native routes (health, API docs).
 */
const { op, publicSecurity, successResponse } = require('../helpers');

module.exports = {
  '/health': {
    ...op('get', {
      tags: ['Gateway'],
      summary: 'Gateway health check',
      description: 'Liveness probe for Docker and orchestration. No authentication required.',
      security: publicSecurity,
      responses: { 200: successResponse },
    }),
  },
  '/api-docs.json': {
    ...op('get', {
      tags: ['Gateway'],
      summary: 'Unified OpenAPI JSON specification',
      description: 'Raw OpenAPI 3 document for all microservices aggregated at the gateway.',
      security: publicSecurity,
      responses: { 200: { description: 'OpenAPI 3.0 JSON document' } },
    }),
  },
  '/api-docs': {
    ...op('get', {
      tags: ['Gateway'],
      summary: 'Swagger UI',
      description: 'Interactive API documentation for the entire FEMS platform.',
      security: publicSecurity,
      responses: { 200: { description: 'Swagger UI HTML' } },
    }),
  },
};
