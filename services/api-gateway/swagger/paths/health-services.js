/**
 * Per-microservice health checks (GET /health on each service port).
 */
const { op, publicSecurity } = require('../helpers');

const SERVICES = [
  { port: 5001, name: 'auth-service' },
  { port: 5002, name: 'user-service' },
  { port: 5003, name: 'extinguisher-service' },
  { port: 5004, name: 'inspection-service' },
  { port: 5005, name: 'reporting-service' },
  { port: 5006, name: 'notification-service' },
];

const paths = {};

for (const { port, name } of SERVICES) {
  paths[`/service-health/${name}`] = {
    ...op('get', {
      tags: ['Service Health'],
      summary: `${name} — GET /health`,
      description: `Liveness probe on port ${port}. Actual path is GET /health on the selected server.`,
      security: publicSecurity,
      servers: [{ url: `http://localhost:${port}`, description: `${name} (port ${port})` }],
      responses: {
        200: { description: 'Service healthy' },
        503: { description: 'Unhealthy (e.g. database disconnected)' },
      },
    }),
  };
}

module.exports = paths;
