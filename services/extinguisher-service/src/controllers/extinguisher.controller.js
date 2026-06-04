/**
 * @file extinguisher.controller.js
 * HTTP handlers for extinguisher routes — delegates to extinguisher.service.js.
 */

const {
  sendSuccess,
  buildPagination,
  parsePaginationQuery,
} = require('@tzw-ltd/shared');
const extinguisherService = require('../services/extinguisher.service');

/**
 * GET /extinguishers
 * @type {import('express').RequestHandler}
 */
async function list(req, res) {
  const { page, limit, offset } = parsePaginationQuery(req.query);
  const { sortBy, order, ...filters } = req.query;

  const result = await extinguisherService.listExtinguishers({
    page,
    limit,
    offset,
    query: filters,
    user: req.user,
    sortBy,
    order,
  });

  return sendSuccess(res, {
    message: 'Extinguishers retrieved',
    data: { extinguishers: result.rows },
    pagination: buildPagination({ total: result.total, page, limit }),
  });
}

/**
 * GET /extinguishers/internal/all
 * @type {import('express').RequestHandler}
 */
async function listInternalAll(req, res) {
  const rows = await extinguisherService.listAllInternal();
  return sendSuccess(res, {
    message: 'All extinguishers (internal)',
    data: { extinguishers: rows },
  });
}

/**
 * GET /extinguishers/expired
 * @type {import('express').RequestHandler}
 */
async function listExpired(req, res) {
  const { page, limit, offset } = parsePaginationQuery(req.query);
  const result = await extinguisherService.listExpired({ page, limit, offset });

  return sendSuccess(res, {
    message: 'Expired extinguishers retrieved',
    data: { extinguishers: result.rows },
    pagination: buildPagination({ total: result.total, page, limit }),
  });
}

/**
 * GET /extinguishers/expiring-soon
 * @type {import('express').RequestHandler}
 */
async function listExpiringSoon(req, res) {
  const { page, limit, offset } = parsePaginationQuery(req.query);
  const result = await extinguisherService.listExpiringSoon({ page, limit, offset });

  return sendSuccess(res, {
    message: 'Expiring soon extinguishers retrieved',
    data: { extinguishers: result.rows },
    pagination: buildPagination({ total: result.total, page, limit }),
  });
}

/**
 * PUT /extinguishers/:id/compliance — internal mesh (inspection-service after complete).
 * @type {import('express').RequestHandler}
 */
async function updateCompliance(req, res) {
  const item = await extinguisherService.updateComplianceFromInspection(
    req.params.id,
    req.body
  );
  return sendSuccess(res, { message: 'Compliance fields updated', data: { extinguisher: item } });
}

/**
 * GET /extinguishers/:id
 * @type {import('express').RequestHandler}
 */
async function getById(req, res) {
  const item = await extinguisherService.getById(req.params.id);
  return sendSuccess(res, { message: 'Extinguisher retrieved', data: { extinguisher: item } });
}

/**
 * POST /extinguishers
 * @type {import('express').RequestHandler}
 */
async function create(req, res) {
  const item = await extinguisherService.createExtinguisher(req.body, req.user);
  return sendSuccess(res, {
    status: 201,
    message: 'Extinguisher created',
    data: { extinguisher: item },
  });
}

/**
 * PUT /extinguishers/:id
 * @type {import('express').RequestHandler}
 */
async function update(req, res) {
  const item = await extinguisherService.updateExtinguisher(req.params.id, req.body);
  return sendSuccess(res, { message: 'Extinguisher updated', data: { extinguisher: item } });
}

/**
 * DELETE /extinguishers/:id
 * @type {import('express').RequestHandler}
 */
async function remove(req, res) {
  await extinguisherService.softDelete(req.params.id);
  return sendSuccess(res, { message: 'Extinguisher deleted', data: null });
}

/** POST /extinguishers/:id/assign-customer — admin links unit to end-user */
async function assignCustomer(req, res) {
  const item = await extinguisherService.assignToCustomer(
    req.params.id,
    req.body.customerId,
  );
  return sendSuccess(res, {
    message: req.body.customerId
      ? 'Extinguisher assigned to user'
      : 'User assignment removed',
    data: { extinguisher: item },
  });
}

module.exports = {
  list,
  listInternalAll,
  listExpired,
  listExpiringSoon,
  updateCompliance,
  getById,
  create,
  update,
  remove,
  assignCustomer,
};
