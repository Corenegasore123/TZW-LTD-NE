/**
 * Seeds admin profile row so /users/me works right after auth login.
 */

'use strict';

const { QueryTypes } = require('sequelize');
const { ADMIN_SEED_ID, ADMIN_SEED_EMAIL, ADMIN_SEED_FULL_NAME } = require('../../constants/seed');

module.exports = {
  async up(queryInterface) {
    const [existing] = await queryInterface.sequelize.query(
      `SELECT id FROM user_profiles WHERE id = :id LIMIT 1`,
      { replacements: { id: ADMIN_SEED_ID }, type: QueryTypes.SELECT }
    );

    if (existing) {
      await queryInterface.sequelize.query(
        `UPDATE user_profiles SET email = :email, updated_at = :now WHERE id = :id`,
        {
          replacements: {
            id: ADMIN_SEED_ID,
            email: ADMIN_SEED_EMAIL,
            now: new Date(),
          },
        }
      );
      console.log(`[user-service] Admin profile exists — email set to ${ADMIN_SEED_EMAIL}`);
      return;
    }

    const now = new Date();
    await queryInterface.bulkInsert('user_profiles', [
      {
        id: ADMIN_SEED_ID,
        email: ADMIN_SEED_EMAIL,
        full_name: ADMIN_SEED_FULL_NAME,
        phone: null,
        role: 'ADMIN',
        created_at: now,
        updated_at: now,
        deleted_at: null,
      },
    ]);

    console.log(`[user-service] Created admin profile ${ADMIN_SEED_EMAIL}`);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('user_profiles', { id: ADMIN_SEED_ID });
  },
};
