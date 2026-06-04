/**
 * @file validate.js
 * Joi validation middleware — strips unknown keys and converts types (dates, numbers).
 */

/**
 * @param {import('joi').ObjectSchema} schema
 * @param {'body'|'query'|'params'} source
 * @returns {import('express').RequestHandler}
 */
function validate(schema, source = 'body') {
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

module.exports = { validate };
