/**
 * @file server.js
 * Entry point for user-service — connects to user_db and listens on PORT (default 5002).
 *
 * Start: `npm start` or `node src/server.js`
 * Dev:   `npm run dev` (Node --watch)
 */

const { createApp, log } = require('./app');
const { PORT } = require('./config/env');
const { connectDatabase } = require('./models');

/**
 * Boots HTTP server after PostgreSQL is reachable.
 */
async function main() {
  try {
    await connectDatabase();
    log.info('Connected to user_db');

    const app = createApp();
    app.listen(PORT, () => {
      log.info(`user-service listening on port ${PORT}`);
      log.info(`Swagger UI: http://localhost:${PORT}/api-docs`);
    });
  } catch (err) {
    log.error('Failed to start user-service', { message: err.message, stack: err.stack });
    process.exit(1);
  }
}

main();
