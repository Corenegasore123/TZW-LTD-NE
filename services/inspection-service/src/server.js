/**
 * @file server.js
 * Entry point for inspection-service (port 5004, database inspection_db).
 *
 * Startup:
 * 1. Load environment variables
 * 2. Connect to PostgreSQL via Sequelize
 * 3. Register overdue inspection cron (node-cron)
 * 4. Listen for HTTP on PORT
 */

const { createApp, log } = require('./app');
const { PORT } = require('./config/env');
const { connectDatabase } = require('./models');
const { startOverdueInspectionsJob } = require('./jobs/overdueInspections.job');

async function main() {
  try {
    await connectDatabase();
    log.info('Connected to inspection_db', { port: PORT });
  } catch (err) {
    log.error('Database connection failed at startup', {
      message: err.message,
      stack: err.stack,
    });
    process.exit(1);
  }

  startOverdueInspectionsJob(log);

  const app = createApp();
  app.listen(PORT, () => {
    log.info(`inspection-service listening on port ${PORT}`);
    log.info(`Swagger UI: http://localhost:${PORT}/api-docs`);
  });
}

main();
