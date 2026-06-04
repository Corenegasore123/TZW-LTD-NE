/**
 * @file maintenance.validation.js
 * Joi schemas for maintenance_logs routes.
 */

const Joi = require('joi');
const { MAINTENANCE_STATUSES, MAINTENANCE_SERVICE_TYPES } = require('../constants/enums');

const uuid = Joi.string().uuid({ version: 'uuidv4' });

const listMaintenanceQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  customerId: uuid.optional(),
  extinguisherId: uuid.optional(),
  status: Joi.string()
    .valid(...MAINTENANCE_STATUSES)
    .optional(),
  sortBy: Joi.string().valid('createdAt', 'scheduledDate', 'maintenanceDate').default('createdAt'),
  order: Joi.string().valid('ASC', 'DESC').default('DESC'),
});

/** Inspector field log — POST /maintenance */
const createMaintenanceBodySchema = Joi.object({
  extinguisherId: uuid.required(),
  inspectionId: uuid.optional().allow(null),
  actionTaken: Joi.string().max(5000).required(),
  maintenanceDate: Joi.date().iso().required(),
  issuesIdentified: Joi.string().max(5000).optional().allow('', null),
  partsReplaced: Joi.string().max(5000).optional().allow('', null),
  cost: Joi.number().min(0).precision(2).optional().allow(null),
  notes: Joi.string().max(5000).optional().allow('', null),
  status: Joi.string()
    .valid('completed', 'in_progress')
    .default('completed'),
  nextMaintenanceDate: Joi.date().iso().optional().allow(null),
  serviceType: Joi.string()
    .valid(...MAINTENANCE_SERVICE_TYPES)
    .optional(),
});

/** Customer portal — POST /maintenance/appointments */
const createAppointmentBodySchema = Joi.object({
  extinguisherId: uuid.required(),
  customerId: uuid.required(),
  type: Joi.string()
    .valid(...MAINTENANCE_SERVICE_TYPES)
    .required(),
  scheduledDate: Joi.date().iso().required(),
  technicianNotes: Joi.string().max(5000).optional().allow('', null),
});

const maintenanceIdParamSchema = Joi.object({
  id: uuid.required(),
});

const extinguisherIdParamSchema = Joi.object({
  extinguisherId: uuid.required(),
});

module.exports = {
  listMaintenanceQuerySchema,
  createMaintenanceBodySchema,
  createAppointmentBodySchema,
  maintenanceIdParamSchema,
  extinguisherIdParamSchema,
};
