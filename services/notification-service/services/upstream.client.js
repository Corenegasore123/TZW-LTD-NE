/**
 * @file upstream.client.js
 * Outbound HTTP to extinguisher-service and inspection-service **internal** routes.
 *
 * These URLs are the same contracts used by reporting-service (see
 * services/reporting-service/clients/upstream.client.js). notification-service
 * does NOT use the public API gateway — it calls peer services on backend-network.
 *
 * Endpoints consumed by the daily 08:00 cron:
 *   GET {EXTINGUISHER_SERVICE_URL}/extinguishers/internal/all
 *   GET {INSPECTION_SERVICE_URL}/inspections/internal/all
 *   GET {INSPECTION_SERVICE_URL}/maintenance/internal/all
 *
 * All three routes are protected by `internalOnly` middleware on the peer service.
 * When INTERNAL_SERVICE_SECRET is set cluster-wide, we send `x-internal-secret`.
 */

const { createInternalHttpClient } = require('@tzw-ltd/shared');
const {
  EXTINGUISHER_SERVICE_URL,
  INSPECTION_SERVICE_URL,
  INTERNAL_SERVICE_SECRET,
} = require('../config/env');

const HEADER_INTERNAL_SECRET = 'x-internal-secret';

/**
 * Builds axios client for a peer microservice base URL.
 *
 * @param {string} baseURL - e.g. http://extinguisher-service:5003
 * @param {string} serviceName - label for structured logs
 * @param {import('winston').Logger} logger
 */
function buildClient(baseURL, serviceName, logger) {
  const defaultHeaders = {};
  if (INTERNAL_SERVICE_SECRET) {
    defaultHeaders[HEADER_INTERNAL_SECRET] = INTERNAL_SERVICE_SECRET;
  }

  return createInternalHttpClient({
    baseURL,
    serviceName,
    logger,
    defaultHeaders,
    timeout: 30000,
  });
}

/**
 * Normalizes FEMS `sendSuccess` envelopes into a plain array.
 * Internal exports use different property names per domain.
 *
 * @param {*} envelope - typically `response.data.data` from axios
 * @param {string[]} [arrayKeys] - keys to check on envelope object
 * @returns {object[]}
 */
function unwrapDomainList(envelope, arrayKeys = ['items', 'rows']) {
  if (!envelope) return [];
  if (Array.isArray(envelope)) return envelope;

  for (const key of arrayKeys) {
    if (Array.isArray(envelope[key])) {
      return envelope[key];
    }
  }

  return [];
}

/**
 * Fetches full extinguisher inventory (deployed units + warehouse SKUs).
 *
 * @param {import('winston').Logger} logger
 * @returns {Promise<object[]>}
 */
async function fetchAllExtinguishers(logger) {
  const client = buildClient(EXTINGUISHER_SERVICE_URL, 'extinguisher-service', logger);

  try {
    const { data } = await client.get('/extinguishers/internal/all');
    return unwrapDomainList(data?.data, ['extinguishers', 'items', 'rows']);
  } catch (err) {
    logger.warn('Failed to fetch extinguishers/internal/all', {
      status: err.response?.status,
      message: err.message,
    });
    return [];
  }
}

/**
 * Fetches all inspection rows from inspection_db.
 *
 * @param {import('winston').Logger} logger
 * @returns {Promise<object[]>}
 */
async function fetchAllInspections(logger) {
  const client = buildClient(INSPECTION_SERVICE_URL, 'inspection-service', logger);

  try {
    const { data } = await client.get('/inspections/internal/all');
    return unwrapDomainList(data?.data, ['inspections', 'items', 'rows']);
  } catch (err) {
    logger.warn('Failed to fetch inspections/internal/all', {
      status: err.response?.status,
      message: err.message,
    });
    return [];
  }
}

/**
 * Fetches all maintenance log rows from inspection_db.
 *
 * @param {import('winston').Logger} logger
 * @returns {Promise<object[]>}
 */
async function fetchAllMaintenance(logger) {
  const client = buildClient(INSPECTION_SERVICE_URL, 'inspection-service', logger);

  try {
    const { data } = await client.get('/maintenance/internal/all');
    return unwrapDomainList(data?.data, ['maintenance', 'maintenanceLogs', 'items', 'rows']);
  } catch (err) {
    logger.warn('Failed to fetch maintenance/internal/all', {
      status: err.response?.status,
      message: err.message,
    });
    return [];
  }
}

/**
 * Parallel fetch used by the daily reminder cron.
 *
 * @param {import('winston').Logger} logger
 * @returns {Promise<{ extinguishers: object[], inspections: object[], maintenance: object[] }>}
 */
async function fetchAllUpstreamData(logger) {
  const [extinguishers, inspections, maintenance] = await Promise.all([
    fetchAllExtinguishers(logger),
    fetchAllInspections(logger),
    fetchAllMaintenance(logger),
  ]);

  return { extinguishers, inspections, maintenance };
}

module.exports = {
  fetchAllExtinguishers,
  fetchAllInspections,
  fetchAllMaintenance,
  fetchAllUpstreamData,
  unwrapDomainList,
};
