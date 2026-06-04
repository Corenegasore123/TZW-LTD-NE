/**
 * @file server.js
 * FEMS Notification Service ÔÇö entry point (port 5006, database notification_db).
 *
 * Responsibilities:
 * 1. POST /notifications/send ÔÇö templated SMTP via nodemailer + NotificationLog audit
 * 2. POST /notifications/schedule-reminder ÔÇö deferred sends in scheduled_reminders
 * 3. node-cron daily 08:00 ÔÇö fetch due items from extinguisher & inspection internal APIs
 * 4. node-cron every minute ÔÇö dispatch due scheduled_reminders rows
 *
 * This service is intentionally NOT registered in the API gateway proxy table.
 * Only peer microservices on backend-network should call it (internalOnly middleware).
 */

require('dotenv').config();

const express = require('express');
const {
  createLogger,
  errorHandler,
  createRateLimiter,
  securityMiddleware,
} = require('@tzw-ltd/shared');

const { PORT, CORS_ORIGIN } = require('./config/env');
const { sequelize, testConnection } = require('./models');
const staffRoutes = require('./routes/staff.routes');
const notificationRoutes = require('./routes/notification.routes');
const internalRoutes = require('./routes/internal.routes');
const { startDailyReminderCron } = require('./jobs/dailyReminder.cron');
const { startScheduledReminderCron } = require('./jobs/scheduledReminder.cron');

/** Winston logger ÔÇö console + logs/service.log */
const logger = createLogger('notification-service');

const app = express();

app.locals.logger = logger;

app.set('trust proxy', 1);

securityMiddleware({ cors: { origin: CORS_ORIGIN, credentials: true } }).forEach((mw) =>
  app.use(mw)
);

/** Generous limit ÔÇö internal mesh only */
app.use(
  createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 500,
    message: 'Too many requests from this IP',
  })
);

app.use(express.json({ limit: '1mb' }));

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    logger.info('HTTP', {
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs: Date.now() - start,
      ip: req.ip,
    });
  });
  next();
});

/**
 * GET /health ÔÇö Docker HEALTHCHECK (no internalOnly so orchestration can probe).
 */
app.get('/health', async (req, res) => {
  try {
    await sequelize.authenticate();
    return res.status(200).json({
      success: true,
      message: 'notification-service healthy',
      data: {
        service: 'notification-service',
        port: PORT,
        database: 'connected',
      },
      pagination: null,
    });
  } catch (err) {
    logger.error('Health check failed', { err: err.message });
    return res.status(503).json({
      success: false,
      message: 'notification-service unhealthy',
      data: { database: 'disconnected' },
      pagination: null,
    });
  }
});

/** Staff reads via API gateway (JWT) */
app.use('/notifications', staffRoutes);

/** Internal mesh: POST send / schedule-reminder */
app.use('/notifications', notificationRoutes);

/** Mesh-only diagnostics and manual cron trigger */
app.use('/internal', internalRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
    data: null,
    pagination: null,
  });
});

app.use(errorHandler);

/**
 * Boots HTTP listener, Sequelize, and background cron tasks.
 */
async function start() {
  try {
    await testConnection();
    logger.info('Connected to notification_db', {
      host: process.env.DB_HOST || process.env.NOTIFICATION_DB_HOST,
      database: process.env.DB_NAME || process.env.NOTIFICATION_DB_NAME,
    });
  } catch (err) {
    logger.error('Database connection failed at startup', { err: err.message });
    process.exit(1);
  }

  startDailyReminderCron(logger);
  startScheduledReminderCron(logger);

  app.listen(PORT, () => {
    logger.info(`notification-service listening on port ${PORT}`);
    logger.info('Internal routes: POST /notifications/send, POST /notifications/schedule-reminder');
  });
}

start();

module.exports = app;
