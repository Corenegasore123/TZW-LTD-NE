/**
 * @file inspection.controller.js
 * HTTP handlers for /inspections routes.
 */

const {
  sendSuccess,
  buildPagination,
  parsePaginationQuery,
  roles,
} = require('@tzw-ltd/shared');
const inspectionService = require('../services/inspection.service');

function resolveInspectorFilter(req) {
  const { inspectorId } = req.query;
  if (inspectorId) return inspectorId;
  if (req.user?.role === roles.INSPECTOR) return req.user.id;
  return undefined;
}

async function list(req, res) {
  const logger = req.app.locals.logger;
  const { page, limit, offset } = parsePaginationQuery(req.query);
  const { status, extinguisherId, dateFrom, dateTo, sortBy, order } = req.query;
  const inspectorId = resolveInspectorFilter(req);

  const result = await inspectionService.listInspections(
    {
      page,
      limit,
      offset,
      status,
      extinguisherId,
      inspectorId,
      dateFrom,
      dateTo,
      sortBy,
      order,
    },
    logger
  );

  return sendSuccess(res, {
    message: 'Inspections retrieved',
    data: { inspections: result.inspections },
    pagination: buildPagination({ total: result.total, page, limit }),
  });
}

async function listAssignedEquipment(req, res) {
  const logger = req.app.locals.logger;
  const equipment = await inspectionService.listAssignedEquipment(req.user, logger);
  return sendSuccess(res, {
    message: 'Assigned equipment retrieved',
    data: { extinguishers: equipment },
  });
}

async function listPending(req, res) {
  const logger = req.app.locals.logger;
  const { page, limit, offset } = parsePaginationQuery(req.query);
  const inspectorId = resolveInspectorFilter(req);

  const result = await inspectionService.listPending(
    { page, limit, offset, inspectorId },
    logger
  );

  return sendSuccess(res, {
    message: 'Pending inspections retrieved',
    data: { inspections: result.inspections },
    pagination: buildPagination({ total: result.total, page, limit }),
  });
}

async function getById(req, res) {
  const logger = req.app.locals.logger;
  const inspection = await inspectionService.getById(req.params.id, logger);
  return sendSuccess(res, { message: 'Inspection retrieved', data: { inspection } });
}

async function listByExtinguisher(req, res) {
  const logger = req.app.locals.logger;
  const inspections = await inspectionService.listByExtinguisher(
    req.params.extinguisherId,
    logger
  );
  return sendSuccess(res, {
    message: 'Inspection history retrieved',
    data: { inspections },
  });
}

async function create(req, res) {
  const logger = req.app.locals.logger;
  const inspection = await inspectionService.scheduleInspection(req.body, req.user, logger);
  return sendSuccess(res, {
    status: 201,
    message: 'Inspection scheduled',
    data: { inspection },
  });
}

async function update(req, res) {
  const logger = req.app.locals.logger;
  const inspection = await inspectionService.updateInspection(
    req.params.id,
    req.body,
    req.user,
    logger
  );
  return sendSuccess(res, { message: 'Inspection updated', data: { inspection } });
}

async function remove(req, res) {
  await inspectionService.deleteInspection(req.params.id);
  return sendSuccess(res, { message: 'Inspection deleted', data: null });
}

async function complete(req, res) {
  const logger = req.app.locals.logger;
  const inspection = await inspectionService.completeInspection(
    req.params.id,
    req.body,
    req.user,
    logger
  );
  return sendSuccess(res, { message: 'Inspection completed', data: { inspection } });
}

async function listInternalAll(req, res) {
  const inspections = await inspectionService.listAllInternal();
  return sendSuccess(res, {
    message: 'Internal inspection export',
    data: { inspections },
  });
}

module.exports = {
  list,
  listPending,
  listAssignedEquipment,
  getById,
  listByExtinguisher,
  create,
  update,
  remove,
  complete,
  listInternalAll,
};
