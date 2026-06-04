/**
 * @file inspection.validation.js
 * Joi schemas for inspection routes.
 */

const Joi = require('joi');
const { INSPECTION_STATUSES, INSPECTION_RESULTS } = require('../constants/enums');

const uuid = Joi.string().uuid({ version: 'uuidv4' });

const listInspectionsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  search: Joi.string().trim().max(200).allow(''),
  status: Joi.string()
    .valid(...INSPECTION_STATUSES)
    .optional(),
  extinguisherId: uuid.optional(),
  inspectorId: uuid.optional(),
  dateFrom: Joi.date().iso().optional(),
  dateTo: Joi.date().iso().optional(),
  sortBy: Joi.string()
    .valid('scheduledDate', 'createdAt', 'status', 'completedDate')
    .default('scheduledDate'),
  order: Joi.string().valid('ASC', 'DESC').default('DESC'),
});

const createInspectionBodySchema = Joi.object({
  extinguisherId: uuid.required(),
  /** Required when ADMIN schedules; ignored for inspectors (self-assignment not used on create). */
  inspectorId: uuid.optional(),
  scheduledDate: Joi.date().iso().required(),
  scheduledTime: Joi.string()
    .pattern(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
    .optional()
    .allow(null, ''),
  findings: Joi.string().max(5000).optional().allow('', null),
  recommendations: Joi.string().max(5000).optional().allow('', null),
  nextInspectionDate: Joi.date().iso().optional(),
  maintenanceId: uuid.optional(),
});

const updateInspectionBodySchema = Joi.object({
  inspectorId: uuid.optional(),
  scheduledDate: Joi.date().iso().optional(),
  scheduledTime: Joi.string()
    .pattern(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
    .optional()
    .allow(null, ''),
  status: Joi.string()
    .valid(...INSPECTION_STATUSES)
    .optional(),
  findings: Joi.string().max(5000).optional().allow('', null),
  recommendations: Joi.string().max(5000).optional().allow('', null),
  nextInspectionDate: Joi.date().iso().optional().allow(null),
}).min(1);

const completeInspectionBodySchema = Joi.object({
  completedDate: Joi.date().iso().default(() => new Date()),
  result: Joi.string()
    .valid(...INSPECTION_RESULTS)
    .required(),
  findings: Joi.string().max(5000).optional().allow('', null),
  recommendations: Joi.string().max(5000).optional().allow('', null),
  nextInspectionDate: Joi.date().iso().optional(),
});

const inspectionIdParamSchema = Joi.object({
  id: uuid.required(),
});

const extinguisherIdParamSchema = Joi.object({
  extinguisherId: uuid.required(),
});

module.exports = {
  listInspectionsQuerySchema,
  createInspectionBodySchema,
  updateInspectionBodySchema,
  completeInspectionBodySchema,
  inspectionIdParamSchema,
  extinguisherIdParamSchema,
};
