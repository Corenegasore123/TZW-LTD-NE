/**
 * @file extinguisher.validation.js
 * Joi schemas for extinguisher HTTP inputs.
 */

const Joi = require('joi');
const {
  EXTINGUISHER_TYPES,
  EXTINGUISHER_SIZES,
  EXTINGUISHER_STATUSES,
} = require('../constants/extinguisherEnums');

/** Reusable extinguisher field definitions. */
const extinguisherFields = {
  serialNumber: Joi.string().trim().max(80).required(),
  productCode: Joi.string().trim().max(40).allow(null, ''),
  location: Joi.string().trim().max(200),
  storageLocation: Joi.string().trim().max(200),
  building: Joi.string().trim().max(120).allow(null, ''),
  floor: Joi.string().trim().max(40).allow(null, ''),
  type: Joi.string().valid(...EXTINGUISHER_TYPES).required(),
  size: Joi.string().valid(...EXTINGUISHER_SIZES).allow(null, ''),
  capacity: Joi.string().trim().max(40).allow(null, ''),
  manufacturer: Joi.string().trim().max(120).allow(null, ''),
  manufacturerName: Joi.string().trim().max(120).allow(null, ''),
  installationDate: Joi.date().iso().allow(null),
  lastInspectionDate: Joi.date().iso().allow(null),
  expiryDate: Joi.date().iso().required(),
  notes: Joi.string().max(5000).allow(null, ''),
  stockQty: Joi.number().integer().min(0),
  price: Joi.number().min(0).allow(null),
  isInventory: Joi.boolean(),
  customerId: Joi.string().uuid().allow(null),
  status: Joi.string().valid(...EXTINGUISHER_STATUSES),
};

/** POST /extinguishers — core fields only (extra keys stripped by Joi) */
const createExtinguisherBodySchema = Joi.object({
  serialNumber: Joi.string().trim().max(80).required(),
  location: Joi.string().trim().max(200).required(),
  storageLocation: Joi.string().trim().max(200),
  type: Joi.string().valid(...EXTINGUISHER_TYPES).required(),
  size: Joi.string().valid(...EXTINGUISHER_SIZES).required(),
  installationDate: Joi.date().iso().allow(null),
  expiryDate: Joi.date().iso().required(),
  status: Joi.string().valid(...EXTINGUISHER_STATUSES).required(),
}).unknown(false);

/** PUT /extinguishers/:id */
const updateExtinguisherBodySchema = Joi.object({
  serialNumber: Joi.string().trim().max(80),
  location: Joi.string().trim().max(200),
  storageLocation: Joi.string().trim().max(200),
  type: Joi.string().valid(...EXTINGUISHER_TYPES),
  size: Joi.string().valid(...EXTINGUISHER_SIZES),
  installationDate: Joi.date().iso().allow(null),
  expiryDate: Joi.date().iso(),
  status: Joi.string().valid(...EXTINGUISHER_STATUSES),
}).min(1).unknown(false);

/** GET /extinguishers query */
const listExtinguishersQuerySchema = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100),
  search: Joi.string().trim().max(200),
  status: Joi.string().valid(...EXTINGUISHER_STATUSES),
  type: Joi.string().valid(...EXTINGUISHER_TYPES),
  location: Joi.string().trim().max(200),
  building: Joi.string().trim().max(120),
  customerId: Joi.string().uuid(),
  inventoryOnly: Joi.boolean(),
  catalog: Joi.boolean(),
  sortBy: Joi.string().valid('createdAt', 'expiryDate'),
  order: Joi.string().valid('ASC', 'DESC', 'asc', 'desc'),
});

/** UUID path param */
const extinguisherIdParamSchema = Joi.object({
  id: Joi.string().uuid().required(),
});

module.exports = {
  createExtinguisherBodySchema,
  updateExtinguisherBodySchema,
  listExtinguishersQuerySchema,
  extinguisherIdParamSchema,
};
