/**
 * @file maintenance.controller.js
 * HTTP handlers for /maintenance routes.
 */

const {
  sendSuccess,
  buildPagination,
  parsePaginationQuery,
  roles,
} = require('@tzw-ltd/shared');
const maintenanceService = require('../services/maintenance.service');

async function list(req, res) {
  const { page, limit, offset } = parsePaginationQuery(req.query);
  let { customerId, extinguisherId, status, sortBy, order } = req.query;
  const logger = req.app.locals.logger;

  if (String(req.user?.role || '').toUpperCase() === roles.USER) {
    customerId = req.user.id;
  }

  const result = await maintenanceService.listMaintenance({
    page,
    limit,
    offset,
    customerId,
    extinguisherId,
    status,
    sortBy,
    order,
    user: req.user,
    logger,
  });

  return sendSuccess(res, {
    message: 'Maintenance records retrieved',
    data: { records: result.records },
    pagination: buildPagination({ total: result.total, page, limit }),
  });
}

async function getById(req, res) {
  const record = await maintenanceService.getById(req.params.id);
  return sendSuccess(res, { message: 'Maintenance record retrieved', data: { record } });
}

async function listByExtinguisher(req, res) {
  const records = await maintenanceService.listByExtinguisher(req.params.extinguisherId);
  return sendSuccess(res, {
    message: 'Maintenance history retrieved',
    data: { records },
  });
}

async function createLog(req, res) {
  const logger = req.app.locals.logger;
  const record = await maintenanceService.logMaintenance(req.body, req.user, logger);
  return sendSuccess(res, {
    status: 201,
    message: 'Maintenance logged',
    data: { record },
  });
}

async function createAppointment(req, res) {
  const logger = req.app.locals.logger;
  const record = await maintenanceService.createAppointment(req.body, req.user, logger);
  return sendSuccess(res, {
    status: 201,
    message: 'Maintenance appointment submitted',
    data: { record },
  });
}

async function listInternalAll(req, res) {
  const records = await maintenanceService.listAllInternal();
  return sendSuccess(res, {
    message: 'Internal maintenance export',
    data: { records },
  });
}

async function listEligibleEquipment(req, res) {
  const logger = req.app.locals.logger;
  const result = await maintenanceService.listEligibleEquipment(req.user, logger);
  return sendSuccess(res, {
    message: 'Eligible equipment for maintenance',
    data: result,
  });
}

module.exports = {
  list,
  getById,
  listByExtinguisher,
  createLog,
  createAppointment,
  listInternalAll,
  listEligibleEquipment,
};
