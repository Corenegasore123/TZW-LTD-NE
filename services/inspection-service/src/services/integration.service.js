/**
 * @file integration.service.js
 * Outbound HTTP to extinguisher-service and notification-service.
 *
 * WHY HTTP INSTEAD OF DIRECT DB ACCESS (microservices rule):
 * - extinguisher_db is owned exclusively by extinguisher-service.
 * - inspection_db cannot JOIN across databases; doing so would couple deployments
 *   and violate the "one database per service" boundary from the TZW LTD architecture spec.
 * - Every call below is an explicit network contract that can be versioned, cached,
 *   and audited independently of Sequelize models in this service.
 */

const { createInternalHttpClient, withUserHeaders, AppError } = require('@tzw-ltd/shared');
const {
  EXTINGUISHER_SERVICE_URL,
  NOTIFICATION_SERVICE_URL,
  USER_SERVICE_URL,
  INTERNAL_SERVICE_SECRET,
  ADMIN_ALERT_EMAIL,
} = require('../config/env');

const HEADER_INTERNAL_SECRET = 'x-internal-secret';

/**
 * Builds axios client with optional internal secret for service mesh calls.
 * @param {string} baseURL
 * @param {import('winston').Logger} logger
 */
function buildClient(baseURL, logger) {
  const headers = {};
  if (INTERNAL_SERVICE_SECRET) {
    headers[HEADER_INTERNAL_SECRET] = INTERNAL_SERVICE_SECRET;
  }

  return createInternalHttpClient({
    baseURL,
    serviceName: 'inspection-service-outbound',
    logger,
    defaultHeaders: headers,
  });
}

/**
 * Fetches a single extinguisher by UUID.
 * Used before scheduling inspections and maintenance to ensure the asset exists.
 *
 * @param {import('winston').Logger} logger
 * @param {string} extinguisherId
 * @param {{ id: string, role: string, email?: string }} [user] - Gateway identity for audit
 * @returns {Promise<object>}
 */
/**
 * Loads all extinguishers for list enrichment (internal mesh route, no user context).
 * @param {import('winston').Logger} logger
 * @returns {Promise<Map<string, object>>}
 */
async function fetchExtinguisherMap(logger) {
  const client = buildClient(EXTINGUISHER_SERVICE_URL, logger);

  try {
    const { data } = await client.get('/extinguishers/internal/all');
    const list = data?.data?.extinguishers;
    if (!Array.isArray(list)) {
      return new Map();
    }
    return new Map(list.map((row) => [String(row.id), row]));
  } catch (err) {
    logger.error('extinguisher-service internal/all failed', { status: err.response?.status });
    return new Map();
  }
}

/**
 * Loads a user profile by UUID (admin gateway identity required).
 * @param {import('winston').Logger} logger
 * @param {string} userId
 * @param {{ id: string, role: string, email?: string }} user
 * @returns {Promise<{ id: string, email: string, fullName?: string, role: string }>}
 */
async function fetchUserProfile(logger, userId, user) {
  const client = buildClient(USER_SERVICE_URL, logger);
  const config = withUserHeaders({ method: 'get', url: `/users/${userId}` }, user);

  try {
    const { data } = await client.request(config);
    const profile = data?.data;
    if (!profile?.email) {
      throw new AppError('Inspector profile not found', 404);
    }
    return profile;
  } catch (err) {
    if (err instanceof AppError) throw err;
    const status = err.response?.status;
    if (status === 404) {
      throw new AppError('Inspector profile not found', 404);
    }
    logger.error('user-service profile fetch failed', { userId, status });
    throw new AppError('Unable to verify inspector profile', 502);
  }
}

async function fetchExtinguisher(logger, extinguisherId, user) {
  const client = buildClient(EXTINGUISHER_SERVICE_URL, logger);
  const config = withUserHeaders({ method: 'get', url: `/extinguishers/${extinguisherId}` }, user);

  try {
    const { data } = await client.request(config);
    const extinguisher = data?.data;
    if (!extinguisher) {
      throw new AppError('Extinguisher not found', 404);
    }
    return extinguisher;
  } catch (err) {
    if (err instanceof AppError) throw err;
    const status = err.response?.status;
    if (status === 404) {
      throw new AppError('Extinguisher not found', 404);
    }
    logger.error('extinguisher-service fetch failed', { extinguisherId, status });
    throw new AppError('Unable to verify extinguisher with inventory service', 502);
  }
}

/**
 * Lists extinguishers assigned to a customer (customer portal maintenance history).
 * Cannot filter maintenance_logs by customer without knowing their extinguisher IDs.
 *
 * @param {import('winston').Logger} logger
 * @param {string} customerId
 * @param {{ id: string, role: string, email?: string }} user
 * @returns {Promise<object[]>}
 */
async function listExtinguishersForCustomer(logger, customerId, user) {
  const client = buildClient(EXTINGUISHER_SERVICE_URL, logger);
  const limit = 100;
  let page = 1;
  let all = [];

  try {
    while (true) {
      const config = withUserHeaders(
        {
          method: 'get',
          url: '/extinguishers',
          params: { customerId, limit, page },
        },
        user
      );
      const { data } = await client.request(config);
      const list = data?.data?.extinguishers;
      if (!Array.isArray(list) || list.length === 0) {
        break;
      }
      all = all.concat(list);

      const totalPages = data?.pagination?.totalPages;
      if (totalPages != null) {
        if (page >= totalPages) break;
      } else if (list.length < limit) {
        break;
      }
      page += 1;
    }

    return all;
  } catch (err) {
    logger.error('extinguisher-service list by customer failed', {
      customerId,
      status: err.response?.status,
      detail: err.response?.data?.message || err.message,
    });
    throw new AppError('Unable to load customer extinguishers', 502);
  }
}

/**
 * Updates extinguisher compliance fields after POST /inspections/:id/complete.
 * Propagates lastInspectionDate and status to extinguisher_db via the owning service.
 *
 * @param {import('winston').Logger} logger
 * @param {string} extinguisherId
 * @param {object} payload
 * @param {{ id: string, role: string, email?: string }} user
 */
async function updateExtinguisherAfterInspection(logger, extinguisherId, payload) {
  const client = buildClient(EXTINGUISHER_SERVICE_URL, logger);

  try {
    await client.put(`/extinguishers/${extinguisherId}/compliance`, payload);
  } catch (err) {
    logger.error('extinguisher-service compliance sync failed', {
      extinguisherId,
      status: err.response?.status,
    });
    throw new AppError('Inspection saved but extinguisher record could not be updated', 502);
  }
}

/**
 * Sends inspection_scheduled confirmation after POST /inspections.
 *
 * @param {import('winston').Logger} logger
 * @param {object} params
 * @param {string} params.to
 * @param {object} params.templateData
 */
async function sendInspectionScheduledEmail(logger, { to, templateData }) {
  const client = buildClient(NOTIFICATION_SERVICE_URL, logger);

  await client.post('/notifications/send', {
    to,
    subject: 'Inspection scheduled — TZW Fire Safety',
    templateName: 'inspection_scheduled',
    templateData,
  });
}

/**
 * Sends inspection_failed alert when result is fail (spec requirement).
 *
 * @param {import('winston').Logger} logger
 * @param {object} params
 */
async function sendInspectionFailedEmail(logger, { to, templateData }) {
  const client = buildClient(NOTIFICATION_SERVICE_URL, logger);

  await client.post('/notifications/send', {
    to: to || ADMIN_ALERT_EMAIL,
    subject: 'Inspection failed — action required',
    templateName: 'inspection_failed',
    templateData,
  });
}

/**
 * Notifies customer/staff when a maintenance appointment is submitted.
 *
 * @param {import('winston').Logger} logger
 * @param {object} params
 */
async function sendMaintenanceScheduledEmail(logger, { to, templateData }) {
  const client = buildClient(NOTIFICATION_SERVICE_URL, logger);

  await client.post('/notifications/send', {
    to,
    subject: 'Maintenance request received — TZW Fire Safety',
    templateName: 'inspection_scheduled',
    templateData: { ...templateData, kind: 'maintenance' },
  });
}

async function fetchUserProfileMap(logger) {
  const client = buildClient(USER_SERVICE_URL, logger);

  try {
    const { data } = await client.get('/users/internal/all');
    const list = data?.data?.users || data?.data?.profiles;
    if (!Array.isArray(list)) {
      return new Map();
    }
    return new Map(list.map((row) => [String(row.id), row]));
  } catch (err) {
    logger.warn('user-service internal/all failed for inspection enrichment', {
      status: err.response?.status,
    });
    return new Map();
  }
}

module.exports = {
  fetchExtinguisherMap,
  fetchUserProfileMap,
  fetchUserProfile,
  fetchExtinguisher,
  listExtinguishersForCustomer,
  updateExtinguisherAfterInspection,
  sendInspectionScheduledEmail,
  sendInspectionFailedEmail,
  sendMaintenanceScheduledEmail,
};
