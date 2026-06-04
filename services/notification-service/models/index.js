/**
 * @file index.js
 * Sequelize bootstrap for notification-service — wires models and associations.
 */

const { Sequelize } = require('sequelize');
const { database, DB_LOGGING } = require('../config/env');

const NotificationLog = require('./NotificationLog');
const NotificationRead = require('./NotificationRead');
const ScheduledReminder = require('./ScheduledReminder');

/**
 * Shared Sequelize connection to notification_db.
 */
const sequelize = new Sequelize({
  dialect: 'postgres',
  host: database.host,
  port: database.port,
  database: database.database,
  username: database.username,
  password: database.password,
  logging: DB_LOGGING ? console.log : false,
  define: {
    underscored: true,
    timestamps: true,
  },
});

NotificationLog.initModel(sequelize);
NotificationRead.initModel(sequelize);
ScheduledReminder.initModel(sequelize);

NotificationLog.hasMany(NotificationRead, {
  foreignKey: 'notificationLogId',
  as: 'reads',
});
NotificationRead.belongsTo(NotificationLog, {
  foreignKey: 'notificationLogId',
  as: 'notificationLog',
});

/** Optional association for eager-loading reminder context from a log row */
ScheduledReminder.hasMany(NotificationLog, {
  foreignKey: 'scheduledReminderId',
  as: 'deliveryLogs',
});
NotificationLog.belongsTo(ScheduledReminder, {
  foreignKey: 'scheduledReminderId',
  as: 'scheduledReminder',
});

/**
 * Verifies database connectivity at startup.
 * @returns {Promise<void>}
 */
async function testConnection() {
  await sequelize.authenticate();
}

module.exports = {
  sequelize,
  NotificationLog,
  NotificationRead,
  ScheduledReminder,
  testConnection,
};
