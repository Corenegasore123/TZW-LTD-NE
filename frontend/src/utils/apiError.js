const GENERIC_MESSAGES = new Set(['Validation failed', 'Validation error', 'Resource already exists']);

const EMAIL_EXISTS_RE = /email already (registered|exists)/i;

/**
 * @param {unknown} err - axios error
 * @param {string} fallback
 * @returns {{ message: string, fieldErrors: Record<string, string> }}
 */
export function parseApiError(err, fallback = 'Something went wrong') {
  const fieldErrors = {};
  const data = err?.response?.data;
  const status = err?.response?.status;

  if (!data) {
    if (!err?.response) {
      return { message: 'Unable to reach the server. Check that the backend is running.', fieldErrors };
    }
    return { message: fallback, fieldErrors };
  }

  if (Array.isArray(data.errors)) {
    for (const item of data.errors) {
      if (item?.field && item?.message) {
        const key = item.field === 'body.email' ? 'email' : item.field;
        fieldErrors[key] = item.message;
      }
    }
  }

  let message = data.message || fallback;

  if (GENERIC_MESSAGES.has(message) && data.errors?.length) {
    message = data.errors.map((e) => e.message).filter(Boolean).join(' ');
  } else if (message === fallback && data.errors?.length) {
    message = data.errors.map((e) => e.message).filter(Boolean).join(' ') || fallback;
  }

  const isDuplicateEmail =
    status === 409 ||
    EMAIL_EXISTS_RE.test(message) ||
    data.errors?.some((e) => EMAIL_EXISTS_RE.test(e.message || ''));

  if (isDuplicateEmail) {
    const emailMsg = 'Email already exists';
    fieldErrors.email = fieldErrors.email || emailMsg;
    message = emailMsg;
  }

  return { message, fieldErrors };
}

export function getApiErrorMessage(err, fallback = 'Something went wrong') {
  return parseApiError(err, fallback).message;
}

const EMAIL_VERIFY_RE = /verify your email/i;

/**
 * Login/register blocked until the account email is confirmed.
 * @param {unknown} err
 * @param {string} [message] - optional pre-parsed message
 */
export function isEmailVerificationRequiredError(err, message) {
  if (err?.isEmailVerificationRequired) return true;
  const msg = message || parseApiError(err, '').message || '';
  if (EMAIL_VERIFY_RE.test(msg)) return true;
  const errors = err?.response?.data?.errors;
  if (Array.isArray(errors) && errors.some((e) => EMAIL_VERIFY_RE.test(e?.message || ''))) {
    return true;
  }
  return false;
}
