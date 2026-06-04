/**
 * @file settings.controller.js
 * Admin system settings (process memory — survives until service restart).
 */

const { AppError, sendSuccess } = require('@tzw-ltd/shared');

/** @type {Map<string, { id: string, key: string, description: string, value: unknown }>} */
const store = new Map([
  [
    'reminder_days',
    {
      id: 'reminder_days',
      key: 'reminder_days',
      description: 'Days before expiry to send email reminders',
      value: [30, 14, 7],
    },
  ],
]);

/** GET /auth/settings */
async function list(req, res) {
  return sendSuccess(res, {
    message: 'Settings retrieved',
    data: Array.from(store.values()),
  });
}

/** PUT /auth/settings/:key */
async function update(req, res) {
  const key = req.params.key;
  const existing = store.get(key);

  if (!existing) {
    throw new AppError(`Unknown setting: ${key}`, 404);
  }

  const value = req.body?.value;
  if (value === undefined) {
    throw new AppError('value is required', 400);
  }

  const updated = { ...existing, value };
  store.set(key, updated);

  return sendSuccess(res, {
    message: 'Setting updated',
    data: updated,
  });
}

module.exports = {
  list,
  update,
};
