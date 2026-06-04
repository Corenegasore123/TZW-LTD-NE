/**
 * @file 20250603000003-add-user-profiles-is-active.js
 * Mirrors auth_users.is_active for admin directory and deactivation.
 */

/** @param {import('sequelize').QueryInterface} queryInterface */
/** @param {import('sequelize').Sequelize} Sequelize */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('user_profiles', 'is_active', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
    await queryInterface.addIndex('user_profiles', ['is_active'], {
      name: 'user_profiles_is_active_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('user_profiles', 'user_profiles_is_active_idx');
    await queryInterface.removeColumn('user_profiles', 'is_active');
  },
};
