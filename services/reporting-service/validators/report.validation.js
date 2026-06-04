/**
 * @file report.validation.js
 * Joi schemas for reporting query parameters.
 */

const Joi = require('joi');

const inventoryQuerySchema = Joi.object({
  period: Joi.string().valid('all', 'daily', 'monthly', 'yearly').default('all'),
  date: Joi.string().isoDate().optional(),
});

const dateRangeSchema = Joi.object({
  startDate: Joi.string().isoDate().optional(),
  endDate: Joi.string().isoDate().optional(),
  status: Joi.string()
    .valid('scheduled', 'completed', 'overdue', 'cancelled')
    .optional(),
});

const exportQuerySchema = Joi.object({
  type: Joi.string()
    .valid('inventory', 'inspection', 'compliance', 'maintenance', 'dashboard')
    .default('compliance'),
  format: Joi.string().valid('pdf', 'csv').required(),
  startDate: Joi.string().isoDate().optional(),
  endDate: Joi.string().isoDate().optional(),
  period: Joi.string().valid('all', 'daily', 'monthly', 'yearly').optional(),
  date: Joi.string().isoDate().optional(),
  status: Joi.string().optional(),
});

/**
 * @param {import('joi').ObjectSchema} schema
 * @param {'query'|'body'|'params'} source
 */
function validate(schema, source = 'query') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });

    if (error) {
      error.isJoi = true;
      return next(error);
    }

    req[source] = value;
    return next();
  };
}

module.exports = {
  inventoryQuerySchema,
  dateRangeSchema,
  exportQuerySchema,
  validate,
};
