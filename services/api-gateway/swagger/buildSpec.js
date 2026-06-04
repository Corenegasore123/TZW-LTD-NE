/**
 * Builds the unified OpenAPI spec: gateway paths + direct service path aliases + validation.
 */
const { components } = require('./components');
const { allPaths: gatewayPaths } = require('./paths');
const { ROUTE_MANIFEST } = require('./routes.manifest');
const { mergePaths } = require('./helpers');

const SERVICE_PORTS = {
  5000: 'API Gateway',
  5001: 'auth-service',
  5002: 'user-service',
  5003: 'extinguisher-service',
  5004: 'inspection-service',
  5005: 'reporting-service',
  5006: 'notification-service',
};

/** @param {number} port */
function serverUrl(port) {
  return `http://localhost:${port}`;
}

/**
 * @param {object} operation
 * @param {string} url
 */
function withServer(operation, url) {
  if (!operation || typeof operation !== 'object') return operation;
  const port = Number(url.split(':').pop());
  return {
    ...operation,
    servers: [{ url, description: SERVICE_PORTS[port] || url }],
  };
}

/**
 * Clones gateway path items onto direct service paths (e.g. /api/auth/login → /auth/login on :5001).
 * @param {object} paths
 */
function buildDirectServicePaths(paths) {
  const direct = {};

  for (const entry of ROUTE_MANIFEST) {
    if (!entry.service || !entry.servicePort) continue;
    if (entry.service === entry.gateway) continue;
    if (entry.gateway.startsWith('/api-docs')) continue;
    if (entry.gateway.startsWith('/service-health/')) continue;
    if (entry.gateway.startsWith('/internal/') && entry.servicePort === 5006) continue;

    const gatewayPathItem = paths[entry.gateway];
    if (!gatewayPathItem) continue;

    const method = entry.method.toLowerCase();
    const sourceOp = gatewayPathItem[method];
    if (!sourceOp) continue;

    if (!direct[entry.service]) {
      direct[entry.service] = {};
    }

    direct[entry.service][method] = withServer(sourceOp, serverUrl(entry.servicePort));
  }

  return direct;
}

/**
 * @param {object} paths
 * @returns {string[]}
 */
function findMissingRoutes(paths) {
  const missing = [];

  for (const entry of ROUTE_MANIFEST) {
    const method = entry.method.toLowerCase();

    if (entry.gateway.startsWith('/service-health/')) {
      const healthPath = `/service-health/${SERVICE_PORTS[entry.servicePort]}`;
      if (!paths[healthPath]?.[method]) {
        missing.push(`${entry.method} ${healthPath}`);
      }
      continue;
    }

    if (!paths[entry.gateway]?.[method]) {
      missing.push(`${entry.method} ${entry.gateway}`);
    }
  }

  return missing;
}

/**
 * @returns {object}
 */
function buildOpenApiSpec(baseInfo, tags, security) {
  const allPathsBuilt = mergePaths(gatewayPaths, buildDirectServicePaths(gatewayPaths));

  const missing = findMissingRoutes(allPathsBuilt);
  if (missing.length > 0) {
    // eslint-disable-next-line no-console
    console.warn('[swagger] Manifest routes missing from spec:', missing);
  }

  const pathCount = Object.keys(allPathsBuilt).length;
  const opCount = Object.values(allPathsBuilt).reduce(
    (n, item) => n + Object.keys(item).filter((k) => ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'].includes(k)).length,
    0,
  );

  return {
    openapi: '3.0.3',
    ...baseInfo,
    tags,
    paths: allPathsBuilt,
    components,
    security,
    'x-route-count': { paths: pathCount, operations: opCount, manifest: ROUTE_MANIFEST.length },
  };
}

module.exports = {
  buildOpenApiSpec,
  buildDirectServicePaths,
  findMissingRoutes,
  SERVICE_PORTS,
};
