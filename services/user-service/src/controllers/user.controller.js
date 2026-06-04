/**
 * @file user.controller.js
 * HTTP handlers for user profile routes — thin layer delegating to user.service.js.
 */

const {
  sendSuccess,
  buildPagination,
  parsePaginationQuery,
} = require('@tzw-ltd/shared');
const userService = require('../services/user.service');

/**
 * GET /users — admin-only paginated directory.
 * @type {import('express').RequestHandler}
 */
async function listUsers(req, res) {
  const { page, limit, offset } = parsePaginationQuery(req.query);
  const { search, role } = req.query;

  const result = await userService.listProfiles({ page, limit, offset, search, role });

  return sendSuccess(res, {
    message: 'Users retrieved',
    data: result.rows,
    pagination: buildPagination({ total: result.total, page, limit }),
  });
}

/**
 * GET /users/me — current user profile from x-user-id header.
 * @type {import('express').RequestHandler}
 */
async function getMe(req, res) {
  const profile = await userService.getMyProfile(req.user.id);
  return sendSuccess(res, { message: 'Profile retrieved', data: profile });
}

/**
 * GET /users/:id — admin or self.
 * @type {import('express').RequestHandler}
 */
async function getById(req, res) {
  const profile = await userService.getProfileById(req.params.id);
  return sendSuccess(res, { message: 'Profile retrieved', data: profile });
}

/**
 * PUT /users/:id — admin or self (field rules in service).
 * @type {import('express').RequestHandler}
 */
async function updateById(req, res) {
  const profile = await userService.updateProfile(req.params.id, req.body, req.user);
  return sendSuccess(res, { message: 'Profile updated', data: profile });
}

/**
 * DELETE /users/:id — admin permanent delete (profile + auth).
 * @type {import('express').RequestHandler}
 */
async function removeById(req, res) {
  await userService.deleteProfile(req.params.id, req.app.locals.logger);
  return sendSuccess(res, { message: 'User deleted', data: null });
}

/**
 * POST /users/internal — cluster-only profile creation.
 * @type {import('express').RequestHandler}
 */
async function createInternal(req, res) {
  const profile = await userService.createProfileInternal(req.body);
  return sendSuccess(res, {
    status: 201,
    message: 'Profile created',
    data: profile,
  });
}

module.exports = {
  listUsers,
  getMe,
  getById,
  updateById,
  removeById,
  createInternal,
};
