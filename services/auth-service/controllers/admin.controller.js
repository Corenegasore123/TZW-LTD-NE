/**
 * @file admin.controller.js
 * Admin-only HTTP handlers.
 */

const { sendSuccess } = require('@tzw-ltd/shared');
const staffService = require('../services/staff.service');

/** POST /auth/admin/staff */
async function createStaff(req, res) {
  const logger = req.app.locals.logger;
  const user = await staffService.createStaffAccount(logger, req.body);

  return sendSuccess(res, {
    status: 201,
    message: 'Staff account created',
    data: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      phone: user.phone,
    },
  });
}

module.exports = {
  createStaff,
};
