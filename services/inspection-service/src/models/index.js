/**
 * @file index.js
 * Sequelize singleton for inspection_db — loads Inspection and MaintenanceLog models.
 */

const { Sequelize } = require('sequelize');
const { database } = require('../config/env');
const Inspection = require('./Inspection');
const MaintenanceLog = require('./MaintenanceLog');

const sequelize = new Sequelize({
  dialect: 'postgres',
  host: database.host,
  port: database.port,
  database: database.database,
  username: database.username,
  password: database.password,
  logging: false,
  define: {
    underscored: true,
    timestamps: true,
  },
});

Inspection.initModel(sequelize);
MaintenanceLog.initModel(sequelize);

/**
 * Verifies PostgreSQL connectivity at startup and for /health.
 */
async function connectDatabase() {
  await sequelize.authenticate();
}

module.exports = {
  sequelize,
  Inspection,
  MaintenanceLog,
  connectDatabase,
};
