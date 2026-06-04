/**
 * @file 20250603000001-create-auth-users.js
 * Creates `auth_users` — credential store for FEMS authentication.
 *
 * Constraints:
 * - email UNIQUE — prevents duplicate registrations (409 at app layer)
 * - role ENUM — ADMIN | INSPECTOR | USER aligned with @tzw-ltd/shared
 */

'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  /**
   * @param {import('sequelize').QueryInterface} queryInterface
   * @param {import('sequelize').Sequelize} Sequelize
   */
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('auth_users', {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
        comment: 'Shared UUID with user_profiles',
      },
      email: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
        comment: 'Unique login email',
      },
      password_hash: {
        type: Sequelize.STRING(255),
        allowNull: false,
        comment: 'bcrypt digest',
      },
      role: {
        type: Sequelize.ENUM('ADMIN', 'INSPECTOR', 'USER'),
        allowNull: false,
        comment: 'Authorization role',
      },
      first_name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      last_name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      phone: {
        type: Sequelize.STRING(30),
        allowNull: true,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      is_verified: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      last_login: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('auth_users', ['email'], { unique: true, name: 'auth_users_email_unique' });
    await queryInterface.addIndex('auth_users', ['role'], { name: 'auth_users_role_idx' });
    await queryInterface.addIndex('auth_users', ['is_active'], { name: 'auth_users_is_active_idx' });
  },

  /**
   * @param {import('sequelize').QueryInterface} queryInterface
   */
  async down(queryInterface) {
    await queryInterface.dropTable('auth_users');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_auth_users_role";');
  },
};
