/**
 * Seeds the only default account: TZW LTD platform admin.
 * Login: corenegasore@gmail.com / @Admin@TZW@1
 */

'use strict';

const bcrypt = require('bcryptjs');
const {
  ADMIN_SEED_ID,
  ADMIN_SEED_EMAIL,
  ADMIN_SEED_PASSWORD,
  ADMIN_SEED_FIRST_NAME,
  ADMIN_SEED_LAST_NAME,
} = require('../../constants/seed');

const BCRYPT_ROUNDS = 12;

module.exports = {
  async up(queryInterface) {
    const [existing] = await queryInterface.sequelize.query(
      `SELECT id FROM auth_users WHERE id = :id OR email = :email LIMIT 1`,
      {
        replacements: { id: ADMIN_SEED_ID, email: ADMIN_SEED_EMAIL },
        type: queryInterface.sequelize.QueryTypes.SELECT,
      }
    );

    if (existing) {
      await queryInterface.sequelize.query(
        `UPDATE auth_users SET email = :email, updated_at = :now WHERE id = :id`,
        {
          replacements: {
            id: ADMIN_SEED_ID,
            email: ADMIN_SEED_EMAIL,
            now: new Date(),
          },
        }
      );
      console.log(`[auth-service] Admin exists — email set to ${ADMIN_SEED_EMAIL}`);
      return;
    }

    const passwordHash = await bcrypt.hash(ADMIN_SEED_PASSWORD, BCRYPT_ROUNDS);
    const now = new Date();

    await queryInterface.bulkInsert('auth_users', [
      {
        id: ADMIN_SEED_ID,
        email: ADMIN_SEED_EMAIL,
        password_hash: passwordHash,
        role: 'ADMIN',
        first_name: ADMIN_SEED_FIRST_NAME,
        last_name: ADMIN_SEED_LAST_NAME,
        phone: null,
        is_active: true,
        is_verified: true,
        last_login: null,
        created_at: now,
        updated_at: now,
      },
    ]);

    console.log(`[auth-service] Created admin ${ADMIN_SEED_EMAIL}`);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('auth_users', { id: ADMIN_SEED_ID });
  },
};
