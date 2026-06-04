/**
 * @file asyncHandler.js
 * Wraps async Express route handlers so rejected promises reach errorHandler.
 *
 * Without this wrapper, an unhandled rejection would not produce the standard JSON envelope.
 *
 * @param {import('express').RequestHandler} fn
 * @returns {import('express').RequestHandler}
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = { asyncHandler };
