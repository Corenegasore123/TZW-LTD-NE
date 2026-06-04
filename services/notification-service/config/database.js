/**
 * @file database.js
 * Sequelize CLI configuration for notification_db migrations and seeders.
 */

const { database, DB_LOGGING, NODE_ENV } = require('./env');

/** @type {import('sequelize').Options} */
const baseConfig = {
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
};

module.exports = {
  development: { ...baseConfig },
  test: { ...baseConfig, database: `${database.database}_test` },
  production: {
    ...baseConfig,
    logging: false,
    dialectOptions: NODE_ENV === 'production' ? { ssl: false } : {},
  },
};
