/**
 * @file index.js
 * Sequelize bootstrap for extinguisher-service — connects to extinguisher_db.
 *
 * Call `connectDatabase()` from server.js before accepting traffic.
 */

const { Sequelize } = require('sequelize');
const { database, DB_LOGGING } = require('../config/env');
const Extinguisher = require('./Extinguisher');

/** Shared Sequelize instance for the lifetime of the process. */
const sequelize = new Sequelize(database.database, database.username, database.password, {
  host: database.host,
  port: database.port,
  dialect: 'postgres',
  logging: DB_LOGGING ? console.log : false,
  define: {
    underscored: true,
    timestamps: true,
  },
});

Extinguisher.initModel(sequelize);

const db = {
  sequelize,
  Sequelize,
  Extinguisher,
};

/**
 * Authenticates against PostgreSQL.
 * @returns {Promise<void>}
 */
async function connectDatabase() {
  await sequelize.authenticate();
}

module.exports = db;
module.exports.connectDatabase = connectDatabase;
