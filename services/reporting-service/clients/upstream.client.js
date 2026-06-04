/**
 * @file upstream.client.js
 * HTTP aggregation layer — reporting-service has NO database.
 *
 * All report data is fetched from internal-only routes on peer microservices
 * over the Docker backend-network. Each function documents the upstream URL.
 */

const { createInternalHttpClient } = require('@tzw-ltd/shared');
const {
  EXTINGUISHER_SERVICE_URL,
  INSPECTION_SERVICE_URL,
  USER_SERVICE_URL,
  UPSTREAM_TIMEOUT_MS,
  INTERNAL_SERVICE_SECRET,
} = require('../config/env');

const HEADER_INTERNAL_SECRET = 'x-internal-secret';

/**
 * Headers required for peer /internal/* routes when INTERNAL_SERVICE_SECRET is set.
 * @returns {Record<string, string>}
 */
function internalMeshHeaders() {
  const headers = {};
  if (INTERNAL_SERVICE_SECRET) {
    headers[HEADER_INTERNAL_SECRET] = INTERNAL_SERVICE_SECRET;
  }
  return headers;
}

/**
 * Axios client scoped to extinguisher-service (port 5003).
 * @param {import('winston').Logger} logger
 */
function createExtinguisherClient(logger) {
  return createInternalHttpClient({
    baseURL: EXTINGUISHER_SERVICE_URL,
    serviceName: 'extinguisher-service',
    logger,
    timeout: UPSTREAM_TIMEOUT_MS,
    defaultHeaders: internalMeshHeaders(),
  });
}

/**
 * Axios client scoped to inspection-service (port 5004).
 * @param {import('winston').Logger} logger
 */
function createInspectionClient(logger) {
  return createInternalHttpClient({
    baseURL: INSPECTION_SERVICE_URL,
    serviceName: 'inspection-service',
    logger,
    timeout: UPSTREAM_TIMEOUT_MS,
    defaultHeaders: internalMeshHeaders(),
  });
}

/**
 * Axios client scoped to user-service (port 5002).
 * @param {import('winston').Logger} logger
 */
function createUserClient(logger) {
  return createInternalHttpClient({
    baseURL: USER_SERVICE_URL,
    serviceName: 'user-service',
    logger,
    timeout: UPSTREAM_TIMEOUT_MS,
    defaultHeaders: internalMeshHeaders(),
  });
}

/**
 * Normalizes FEMS envelope `data` into a plain array.
 * Internal routes return `{ success, data: [...] }` or `{ data: { items: [] } }`.
 *
 * @param {*} payload
 * @returns {object[]}
 */
function unwrapList(payload) {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.rows)) return payload.rows;
  if (Array.isArray(payload.extinguishers)) return payload.extinguishers;
  if (Array.isArray(payload.inspections)) return payload.inspections;
  if (Array.isArray(payload.records)) return payload.records;
  if (Array.isArray(payload.maintenance)) return payload.maintenance;
  if (Array.isArray(payload.logs)) return payload.logs;
  if (Array.isArray(payload.profiles)) return payload.profiles;
  if (Array.isArray(payload.users)) return payload.users;
  if (payload.data && typeof payload.data === 'object') {
    return unwrapList(payload.data);
  }
  return [];
}

/**
 * HTTP aggregation: full extinguisher inventory for reporting.
 * Source: extinguisher-service GET /extinguishers/internal/all (internalOnly, no JWT).
 *
 * @param {import('winston').Logger} logger
 * @returns {Promise<object[]>}
 */
async function fetchAllExtinguishers(logger) {
  const client = createExtinguisherClient(logger);

  // Aggregate extinguisher_db rows via internal mesh route (not exposed on public gateway).
  const response = await client.get('/extinguishers/internal/all');
  return unwrapList(response.data?.data);
}

/**
 * HTTP aggregation: all inspection records for reporting.
 * Source: inspection-service GET /inspections/internal/all (internalOnly).
 *
 * @param {import('winston').Logger} logger
 * @returns {Promise<object[]>}
 */
async function fetchAllInspections(logger) {
  const client = createInspectionClient(logger);

  // Aggregate inspection_db.inspections — used for dashboard counts and inspection reports.
  const response = await client.get('/inspections/internal/all');
  return unwrapList(response.data?.data);
}

/**
 * HTTP aggregation: all maintenance log rows for reporting.
 * Source: inspection-service GET /maintenance/internal/all (internalOnly).
 *
 * @param {import('winston').Logger} logger
 * @returns {Promise<object[]>}
 */
async function fetchAllMaintenance(logger) {
  const client = createInspectionClient(logger);

  // Aggregate inspection_db.maintenance_logs — used for maintenance report and dashboard tail.
  const response = await client.get('/maintenance/internal/all');
  return unwrapList(response.data?.data);
}

/**
 * Fetches all three upstream datasets in parallel for endpoints that need cross-service joins.
 *
 * @param {import('winston').Logger} logger
 * @returns {Promise<{ extinguishers: object[], inspections: object[], maintenance: object[] }>}
 */
/**
 * HTTP aggregation: all user profiles for name resolution in reports.
 * Source: user-service GET /users/internal/all
 *
 * @param {import('winston').Logger} logger
 * @returns {Promise<object[]>}
 */
async function fetchAllProfiles(logger) {
  const client = createUserClient(logger);
  try {
    const response = await client.get('/users/internal/all');
    return unwrapList(response.data?.data);
  } catch (err) {
    logger.warn('user-service internal/all failed — reports will omit names', {
      status: err.response?.status,
    });
    return [];
  }
}

async function fetchAllUpstreamData(logger) {
  const [extinguishers, inspections, maintenance, profiles] = await Promise.all([
    fetchAllExtinguishers(logger),
    fetchAllInspections(logger),
    fetchAllMaintenance(logger),
    fetchAllProfiles(logger),
  ]);

  return { extinguishers, inspections, maintenance, profiles };
}

module.exports = {
  fetchAllExtinguishers,
  fetchAllInspections,
  fetchAllMaintenance,
  fetchAllProfiles,
  fetchAllUpstreamData,
  unwrapList,
};
