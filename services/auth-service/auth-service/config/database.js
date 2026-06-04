/**
 * @file database.js
 * Sequelize CLI configuration for auth_db migrations and seeders.
 *
 * Runtime Sequelize instance is created in models/index.js using the same
 * credentials from config/env.js.
 */

const {
  database,
  DB_LOGGING,
  NODE_ENV,
} = require('./env');

/**
 * Base dialect options shared across sequelize-cli environments.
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
    /** Map camelCase model attrs to snake_case columns */
    underscored: true,
    /** Automatic created_at / updated_at columns */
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
