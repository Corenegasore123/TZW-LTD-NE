/**
 * Permanent removal of auth credentials and related rows.
 */

const { AppError } = require('@tzw-ltd/shared');
const { AuthUser, RefreshToken, OtpCode } = require('../models');

/**
 * Hard-deletes auth user, refresh tokens, and OTP rows.
 * @param {string} userId
 */
async function deleteUserById(userId) {
  const user = await AuthUser.findByPk(userId);
  if (!user) {
    throw new AppError('Auth user not found', 404);
  }

  await RefreshToken.destroy({ where: { userId } });
  await OtpCode.destroy({ where: { userId } });
  await user.destroy({ force: true });
}

module.exports = {
  deleteUserById,
};
