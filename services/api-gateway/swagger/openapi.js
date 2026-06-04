/**
 * @file openapi.js
 * Unified OpenAPI 3.0 document — ALL FEMS microservice APIs in one Swagger UI.
 *
 * Includes:
 *   - Every gateway route (/api/* on port 5000)
 *   - Direct service path aliases (/auth/* on :5001, /users/* on :5002, etc.)
 *   - Notification internal routes (/internal/* on :5006)
 *   - Per-service health checks
 *
 * View at: http://localhost:5000/api-docs
 */

const { buildOpenApiSpec } = require('./buildSpec');

const API_TITLE = 'TZW FEMS — Complete API Reference';
const API_VERSION = '1.0.0';

const API_DESCRIPTION =
  '**Complete API documentation for all FEMS microservices.**\n\n' +
  '### Services\n' +
  '| Port | Service |\n' +
  '|------|----------|\n' +
  '| 5000 | API Gateway (public entry) |\n' +
  '| 5001 | auth-service |\n' +
  '| 5002 | user-service |\n' +
  '| 5003 | extinguisher-service |\n' +
  '| 5004 | inspection-service (+ maintenance) |\n' +
  '| 5005 | reporting-service |\n' +
  '| 5006 | notification-service |\n\n' +
  '**Internal routes** require `x-internal-secret` (service mesh only, no Bearer token).';

const tags = [
  { name: 'Gateway', description: 'API Gateway health and Swagger UI' },
  { name: 'Auth', description: 'Registration, login, OTP, tokens, passwords (auth-service)' },
  { name: 'Auth Admin', description: 'Staff creation, settings, audit logs (auth-service)' },
  { name: 'Users', description: 'User profiles and directory (user-service)' },
  { name: 'Extinguishers', description: 'Fire extinguisher inventory (extinguisher-service)' },
  { name: 'Inspections', description: 'Field inspections (inspection-service)' },
  { name: 'Maintenance', description: 'Maintenance logs and appointments (inspection-service)' },
  { name: 'Notifications', description: 'In-app alerts and email log (notification-service)' },
  { name: 'Reports', description: 'Dashboard KPIs and exports (reporting-service)' },
  { name: 'Service Health', description: 'GET /health on each microservice port' },
  {
    name: 'Internal (mesh only)',
    description: 'Service-to-service calls with x-internal-secret. Not for browser clients.',
  },
];

const openApiSpec = buildOpenApiSpec(
  {
    info: {
      title: API_TITLE,
      version: API_VERSION,
      description: API_DESCRIPTION,
    },
    servers: [
      { url: process.env.API_GATEWAY_PUBLIC_URL || 'http://localhost:5000', description: 'API Gateway (recommended)' },
      { url: process.env.NGINX_PUBLIC_URL || 'http://localhost:8080', description: 'Via nginx (frontend + /api)' },
      { url: 'http://localhost:5001', description: 'auth-service direct' },
      { url: 'http://localhost:5002', description: 'user-service direct' },
      { url: 'http://localhost:5003', description: 'extinguisher-service direct' },
      { url: 'http://localhost:5004', description: 'inspection-service direct' },
      { url: 'http://localhost:5005', description: 'reporting-service direct' },
      { url: 'http://localhost:5006', description: 'notification-service direct' },
    ],
  },
  tags,
  [{ bearerAuth: [] }],
);

module.exports = {
  openApiSpec,
};
