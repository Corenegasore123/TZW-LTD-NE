/**
 * @file server.js
 * Entry point for extinguisher-service — connects to extinguisher_db, starts cron, listens on PORT.
 *
 * Start: `npm start` or `node src/server.js`
 * Dev:   `npm run dev` (Node --watch)
 */

const { createApp, log } = require('./app');
const { PORT } = require('./config/env');
const { connectDatabase } = require('./models');
const { startExpiryCron, stopExpiryCron } = require('./jobs/expiryCron');

/**
 * Boots HTTP server after PostgreSQL is reachable and schedules daily expiry job.
 */
async function main() {
  try {
    await connectDatabase();
    log.info('Connected to extinguisher_db');

    startExpiryCron();

    const app = createApp();
    const server = app.listen(PORT, () => {
      log.info(`extinguisher-service listening on port ${PORT}`);
      log.info(`Swagger UI: http://localhost:${PORT}/api-docs`);
    });

    /** Graceful shutdown — stop cron before closing HTTP */
    const shutdown = (signal) => {
      log.info(`${signal} received — shutting down`);
      stopExpiryCron();
      server.close(() => process.exit(0));
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    log.error('Failed to start extinguisher-service', {
      message: err.message,
      stack: err.stack,
    });
    process.exit(1);
  }
}

main();
