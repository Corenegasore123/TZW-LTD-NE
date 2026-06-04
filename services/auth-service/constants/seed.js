/**
 * I use these fixed values for the one seeded admin account.
 * The UUID here must match user-service admin profile seed or /users/me breaks.
 */

const ADMIN_SEED_ID = '00000000-0000-4000-8000-000000000001';
const ADMIN_SEED_EMAIL = 'corenegasore@gmail.com';
const ADMIN_SEED_PASSWORD = '@Admin@TZW@1';
const ADMIN_SEED_FIRST_NAME = 'Admin';
const ADMIN_SEED_LAST_NAME = 'TZW';

module.exports = {
  ADMIN_SEED_ID,
  ADMIN_SEED_EMAIL,
  ADMIN_SEED_PASSWORD,
  ADMIN_SEED_FIRST_NAME,
  ADMIN_SEED_LAST_NAME,
};
