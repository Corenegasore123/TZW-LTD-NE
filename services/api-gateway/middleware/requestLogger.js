/**
 * @file requestLogger.js
 * HTTP request/response logging middleware for the API gateway.
 * Uses the Winston logger from @tzw-ltd/shared (JSON file + colorized console).
 */

/**
 * Factory that returns Express middleware logging each request and its completion.
 *
 * @param {import('winston').Logger} logger — Instance from createLogger('api-gateway')
 * @returns {import('express').RequestHandler}
 */
function requestLogger(logger) {
  /**
   * @param {import('express').Request} req
   * @param {import('express').Response} res
   * @param {import('express').NextFunction} next
   */
  return function requestLoggerMiddleware(req, res, next) {
    // Record high-resolution start time for duration calculation on finish
    const start = process.hrtime.bigint();

    // Log inbound request metadata (never log Authorization or cookies)
    logger.info('Incoming request', {
      method: req.method,
      path: req.originalUrl || req.url,
      ip: req.ip || req.socket?.remoteAddress,
      userAgent: req.get('user-agent'),
      userId: req.user?.id ?? req.get('x-user-id') ?? null,
    });

    // Hook response finish to log status and elapsed milliseconds
    res.on('finish', () => {
      const end = process.hrtime.bigint();
      const durationMs = Number(end - start) / 1e6;

      const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';

      logger.log(level, 'Request completed', {
        method: req.method,
        path: req.originalUrl || req.url,
        statusCode: res.statusCode,
        durationMs: Math.round(durationMs * 100) / 100,
        userId: req.user?.id ?? null,
      });
    });

    // Continue the middleware chain
    return next();
  };
}

module.exports = {
  requestLogger,
};
