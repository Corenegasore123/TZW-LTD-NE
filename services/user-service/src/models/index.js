/**
 * @file index.js
 * Sequelize bootstrap for user-service — connects to user_db and loads UserProfile.
 *
 * Import this module from services/controllers after the process starts.
 * Call `connectDatabase()` from server.js before accepting traffic.
 */

const { Sequelize } = require('sequelize');
const { database, DB_LOGGING } = require('../config/env');
const UserProfile = require('./UserProfile');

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

/** Register models on the instance. */
UserProfile.initModel(sequelize);

const db = {
  sequelize,
  Sequelize,
  UserProfile,
};

/**
 * Authenticates against PostgreSQL and syncs model metadata (no force sync in prod).
 * @returns {Promise<void>}
 */
async function connectDatabase() {
  await sequelize.authenticate();
}

module.exports = db;
module.exports.connectDatabase = connectDatabase;
