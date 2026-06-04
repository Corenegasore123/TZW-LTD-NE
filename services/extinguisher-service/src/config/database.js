/**
 * @file database.js
 * Sequelize CLI configuration for extinguisher_db migrations and seeders.
 *
 * The runtime app uses `src/models/index.js` with the same credentials from env.js.
 * This file exports the shape sequelize-cli expects: development, test, production.
 */

const { database, DB_LOGGING, NODE_ENV } = require('./env');

/**
 * Base dialect options shared across environments.
 * @type {import('sequelize').Options}
 */
const baseConfig = {
  dialect: 'postgres',
  host: database.host,
  port: database.port,
  database: database.database,
  username: database.username,
  password: database.password,
  logging: DB_LOGGING ? console.log : false,
  define: {
    /** snake_case columns in PostgreSQL */
    underscored: true,
    /** Automatic created_at / updated_at */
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
