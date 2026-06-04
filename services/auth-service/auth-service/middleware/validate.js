/**
 * @file validate.js
 * Joi validation middleware factory for auth routes.
 */

const { AppError } = require('@tzw-ltd/shared');

/**
 * Validates req.body, req.query, or req.params against a Joi schema.
 *
 * @param {import('joi').ObjectSchema} schema
 * @param {'body'|'query'|'params'} source - Request property to validate
 * @returns {import('express').RequestHandler}
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((d) => ({
        field: d.path.join('.') || source,
        message: d.message.replace(/"/g, ''),
      }));
      return next(new AppError('Validation failed', 400, { errors }));
    }

    req[source] = value;
    return next();
  };
}

module.exports = validate;
