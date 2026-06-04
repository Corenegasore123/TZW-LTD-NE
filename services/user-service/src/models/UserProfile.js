/**
 * @file UserProfile.js
 * Sequelize model for extended user metadata stored in user_db.
 *
 * The primary key `id` is the same UUID issued by auth-service — this service does
 * NOT manage passwords or JWTs; it only stores profile fields for staff and customers.
 *
 * Roles align with @tzw-ltd/shared constants: ADMIN | INSPECTOR | USER.
 */

const { DataTypes, Model } = require('sequelize');
const { ALL_ROLES } = require('@tzw-ltd/shared').roles;

/**
 * @typedef {object} UserProfileAttributes
 * @property {string} id - UUID from auth-service (primary key)
 * @property {string} email - Unique contact email (mirrors auth for display/search)
 * @property {string} fullName - Legal or display name
 * @property {string|null} phone - Optional phone number
 * @property {string} role - ADMIN | INSPECTOR | USER
 * @property {Date} createdAt
 * @property {Date} updatedAt
 * @property {Date|null} deletedAt - Set when admin soft-deletes the profile
 */

/**
 * User profile entity — one row per platform user.
 * @extends {Model<UserProfileAttributes>}
 */
class UserProfile extends Model {
  /**
   * Factory used by models/index.js to register the model on the shared Sequelize instance.
   *
   * @param {import('sequelize').Sequelize} sequelize
   * @returns {typeof UserProfile}
   */
  static initModel(sequelize) {
    UserProfile.init(
      {
        /**
         * UUID primary key — must match auth.users.id for the same person.
         */
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
          defaultValue: DataTypes.UUIDV4,
          comment: 'Auth user UUID — shared across microservices',
        },

        /** Unique email for admin directory search and display. */
        email: {
          type: DataTypes.STRING(255),
          allowNull: false,
          unique: true,
          validate: { isEmail: true },
          comment: 'User email address',
        },

        /** Human-readable name shown in dashboards and certificates. */
        fullName: {
          type: DataTypes.STRING(200),
          allowNull: false,
          field: 'full_name',
          comment: 'Display / legal full name',
        },

        /** Optional mobile or landline. */
        phone: {
          type: DataTypes.STRING(30),
          allowNull: true,
          defaultValue: null,
          comment: 'Contact phone number',
        },

        /**
         * Authorization role stored for profile context; gateway enforces access via x-user-role.
         * @type {import('@tzw-ltd/shared').roles.ADMIN | string}
         */
        role: {
          type: DataTypes.ENUM(...ALL_ROLES),
          allowNull: false,
          comment: 'FEMS role: ADMIN, INSPECTOR, or USER',
        },

        /** False disables login; synced to auth_users.is_active */
        isActive: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: true,
          field: 'is_active',
          comment: 'Account enabled for sign-in',
        },
      },
      {
        sequelize,
        modelName: 'UserProfile',
        tableName: 'user_profiles',
        paranoid: true,
        underscored: true,
        indexes: [
          { unique: true, fields: ['email'] },
          { fields: ['role'] },
          { fields: ['deleted_at'] },
        ],
      }
    );

    return UserProfile;
  }

  /**
   * JSON shape returned to API clients (camelCase).
   * @returns {object}
   */
  toSafeJSON() {
    const row = this.get({ plain: true });
    return {
      id: row.id,
      email: row.email,
      fullName: row.fullName,
      phone: row.phone ?? null,
      role: row.role,
      isActive: row.isActive !== false,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt ?? null,
    };
  }
}

module.exports = UserProfile;
