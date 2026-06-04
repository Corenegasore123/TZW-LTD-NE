/**
 * @file index.js
 * Sequelize bootstrap for auth-service — wires models and associations.
 */

const { Sequelize } = require('sequelize');
const { database, DB_LOGGING } = require('../config/env');

const AuthUser = require('./AuthUser');
const RefreshToken = require('./RefreshToken');
const OtpCode = require('./OtpCode');

/**
 * Shared Sequelize connection to auth_db.
 * Parameterized queries prevent SQL injection.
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

AuthUser.initModel(sequelize);
RefreshToken.initModel(sequelize);
OtpCode.initModel(sequelize);

/** One user may have many refresh sessions (multi-device) and OTP rows over time. */
AuthUser.hasMany(RefreshToken, { foreignKey: 'userId', as: 'refreshTokens' });
RefreshToken.belongsTo(AuthUser, { foreignKey: 'userId', as: 'user' });

AuthUser.hasMany(OtpCode, { foreignKey: 'userId', as: 'otpCodes' });
OtpCode.belongsTo(AuthUser, { foreignKey: 'userId', as: 'user' });

/**
 * Verifies database connectivity at startup.
 * @returns {Promise<void>}
 */
async function testConnection() {
  await sequelize.authenticate();
}

module.exports = {
  sequelize,
  AuthUser,
  RefreshToken,
  OtpCode,
  testConnection,
};
