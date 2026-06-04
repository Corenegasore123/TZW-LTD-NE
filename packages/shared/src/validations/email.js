/**
 * @file email.js
 * TZW LTD email rules: must include @, no capital letters, basic format check.
 */

const EMAIL_FORMAT_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates raw email input before normalize/store.
 * @param {string} raw
 * @param {{ required?: boolean }} [opts]
 * @returns {{ ok: true, value: string } | { ok: false, message: string }}
 */
function assertEmailFormat(raw, { required = true } = {}) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) {
    return required
      ? { ok: false, message: 'Email is required' }
      : { ok: true, value: '' };
  }
  if (/[A-Z]/.test(trimmed)) {
    return { ok: false, message: 'Email must not contain capital letters' };
  }
  if (!trimmed.includes('@')) {
    return { ok: false, message: 'Email must contain @' };
  }
  if (trimmed.length > 255) {
    return { ok: false, message: 'Email must be at most 255 characters' };
  }
  if (!EMAIL_FORMAT_RE.test(trimmed)) {
    return { ok: false, message: 'Please enter a valid email address' };
  }
  return { ok: true, value: trimmed.toLowerCase() };
}

/**
 * Joi email field used by auth-service and user-service validators.
 * @param {typeof import('joi')} Joi
 * @param {{ required?: boolean }} [opts]
 */
function createEmailSchema(Joi, { required = true } = {}) {
  let schema = Joi.string().trim().max(255);
  if (required) schema = schema.required();
  else schema = schema.optional().allow('', null);

  return schema.custom((value, helpers) => {
    const result = assertEmailFormat(value, { required });
    if (!result.ok) {
      return helpers.error('any.custom', { message: result.message });
    }
    return result.value || value;
  });
}

module.exports = {
  EMAIL_FORMAT_RE,
  assertEmailFormat,
  createEmailSchema,
};
