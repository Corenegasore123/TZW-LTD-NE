/**
 * @file proxy.js
 * http-proxy-middleware routes for TZW LTD microservices.
 * Maps /api/auth/* → auth-service /auth/*, /api/users/* → /users/*, etc.
 */

// Factory from http-proxy-middleware v3
const { createProxyMiddleware } = require('http-proxy-middleware');

// Gateway identity header names (must match packages/shared gatewayAuth.js)
const {
  HEADER_USER_ID,
  HEADER_USER_ROLE,
  HEADER_USER_EMAIL,
} = require('@tzw-ltd/shared');

/**
 * Injects authenticated user identity as trust headers for internal microservices.
 *
 * @param {import('http-proxy-middleware/dist/types').FixRequestBody} proxyReq
 * @param {import('express').Request} req
 */
function applyUserHeaders(proxyReq, req) {
  // Only set headers when JWT middleware attached req.user
  if (!req.user) {
    return;
  }

  proxyReq.setHeader(HEADER_USER_ID, req.user.id);
  proxyReq.setHeader(HEADER_USER_ROLE, req.user.role);
  if (req.user.email) {
    proxyReq.setHeader(HEADER_USER_EMAIL, req.user.email);
  }
}

/**
 * Shared proxy options — rewrites stripped mount path to the service prefix.
 *
 * Express mounts each proxy at `/api/auth`, etc., so the proxy sees `/login` not
 * `/api/auth/login`. We prepend `/auth` → `/auth/login` on the upstream service.
 *
 * @param {string} target — Base URL of the target microservice
 * @param {string} servicePrefix — Downstream path prefix (e.g. `/auth`, `/users`)
 * @returns {import('http-proxy-middleware').Options}
 */
/**
 * Builds upstream path for a mounted proxy (handles both stripped and full paths).
 * @param {string} path — Path seen by http-proxy-middleware
 * @param {string} servicePrefix — e.g. `/auth`
 */
function rewriteToServicePath(path, servicePrefix) {
  const segment = path.startsWith('/') ? path : `/${path}`;
  const prefix = servicePrefix.endsWith('/') ? servicePrefix.slice(0, -1) : servicePrefix;

  // Some Express versions pass the full `/api/...` path
  if (segment.startsWith('/api/')) {
    return segment.replace(/^\/api/, '');
  }

  // Mounted at `/api/auth` → proxy sees `/login` → `/auth/login`
  return `${prefix}${segment}`;
}

function buildProxyOptions(target, servicePrefix) {
  return {
    target,
    changeOrigin: true,
    pathRewrite(path) {
      return rewriteToServicePath(path, servicePrefix);
    },
    on: {
      proxyReq(proxyReq, req) {
        applyUserHeaders(proxyReq, req);
      },
      error(err, req, res) {
        if (res.writeHead) {
          res.writeHead(502, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              success: false,
              message: 'Upstream service unavailable',
              data: null,
              pagination: null,
            })
          );
        }
      },
    },
    logger: process.env.NODE_ENV === 'development' ? console : undefined,
  };
}

/** Resolved upstream URLs (Docker DNS hostnames from .env.example). */
const TARGETS = {
  auth: process.env.AUTH_SERVICE_URL || 'http://auth-service:5001',
  users: process.env.USER_SERVICE_URL || 'http://user-service:5002',
  extinguishers: process.env.EXTINGUISHER_SERVICE_URL || 'http://extinguisher-service:5003',
  inspections: process.env.INSPECTION_SERVICE_URL || 'http://inspection-service:5004',
  maintenance: process.env.INSPECTION_SERVICE_URL || 'http://inspection-service:5004',
  reports: process.env.REPORTING_SERVICE_URL || 'http://reporting-service:5005',
  notifications: process.env.NOTIFICATION_SERVICE_URL || 'http://notification-service:5006',
};

/**
 * Proxy route table: gateway path prefix → upstream base URL.
 * @type {readonly { mount: string, target: string, note?: string }[]}
 */
const PROXY_ROUTES = [
  { mount: '/api/auth', target: TARGETS.auth, servicePrefix: '/auth' },
  { mount: '/api/users', target: TARGETS.users, servicePrefix: '/users' },
  { mount: '/api/extinguishers', target: TARGETS.extinguishers, servicePrefix: '/extinguishers' },
  { mount: '/api/inspections', target: TARGETS.inspections, servicePrefix: '/inspections' },
  { mount: '/api/maintenance', target: TARGETS.maintenance, servicePrefix: '/maintenance' },
  { mount: '/api/reports', target: TARGETS.reports, servicePrefix: '/reports' },
  { mount: '/api/notifications', target: TARGETS.notifications, servicePrefix: '/notifications' },
];

/**
 * Registers all reverse-proxy middlewares on the Express application.
 *
 * @param {import('express').Application} app
 */
function mountProxies(app) {
  PROXY_ROUTES.forEach(({ mount, target, servicePrefix }) => {
    app.use(mount, createProxyMiddleware(buildProxyOptions(target, servicePrefix)));
  });
}

module.exports = {
  mountProxies,
  buildProxyOptions,
  PROXY_ROUTES,
  TARGETS,
  applyUserHeaders,
};
