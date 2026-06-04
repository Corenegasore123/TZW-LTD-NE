/**
 * Internal cluster-only endpoints (user-service, etc.).
 */

const { sendSuccess } = require('@tzw-ltd/shared');
const userDeletionService = require('../services/userDeletion.service');

/**
 * DELETE /auth/internal/users/:id
 */
async function deleteUser(req, res) {
  await userDeletionService.deleteUserById(req.params.id);
  return sendSuccess(res, { message: 'Auth user deleted', data: null });
}

module.exports = {
  deleteUser,
};
