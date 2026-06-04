/**
 * Client-side validators — kept in sync with auth and extinguisher Joi rules on the API.
 * Returns { valid: boolean, fieldErrors: Record<string, string> } for inline field messages.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+]?[\d\s\-().]{7,20}$/;

/** Trim and lowercase email for consistent comparison with server. */
export function normalizeEmail(value = '') {
  return String(value).trim().toLowerCase();
}

export function validateEmail(value, { required = true } = {}) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return required ? 'Email is required' : null;
  }
  if (/[A-Z]/.test(trimmed)) return 'Email must not contain capital letters';
  if (!trimmed.includes('@')) return 'Email must contain @';
  if (trimmed.length > 255) return 'Email must be at most 255 characters';
  if (!EMAIL_RE.test(trimmed)) return 'Please enter a valid email address';
  return null;
}

export function validatePassword(value, { required = true } = {}) {
  const p = String(value ?? '');
  if (!p) return required ? 'Password is required' : null;
  if (p.length < 8) return 'Password must be at least 8 characters';
  if (p.length > 128) return 'Password must be at most 128 characters';
  if (!/[a-z]/.test(p)) return 'Password must contain a lowercase letter';
  if (!/[A-Z]/.test(p)) return 'Password must contain an uppercase letter';
  if (!/\d/.test(p)) return 'Password must contain a number';
  if (!/[^A-Za-z0-9]/.test(p)) return 'Password must contain a special character';
  return null;
}

export function validateFullName(value, { required = true } = {}) {
  const name = String(value ?? '').trim();
  if (!name) return required ? 'Full name is required' : null;
  if (name.length < 2) return 'Full name must be at least 2 characters';
  if (name.length > 255) return 'Full name must be at most 255 characters';
  return null;
}

/** Optional phone — empty is allowed; non-empty must match backend pattern. */
export function validatePhone(value) {
  const phone = String(value ?? '').trim();
  if (!phone) return null;
  if (phone.length < 7) return 'Phone number must be at least 7 characters';
  if (phone.length > 20) return 'Phone number must be at most 20 characters';
  if (!PHONE_RE.test(phone)) return 'Please enter a valid phone number';
  return null;
}

/** Six-digit numeric OTP / reset code. */
export function validateOtpCode(value) {
  const code = String(value ?? '').trim();
  if (!code) return 'Verification code is required';
  if (!/^\d{6}$/.test(code)) return 'Code must be exactly 6 digits';
  return null;
}

export function validateLoginForm({ email, password }) {
  const fieldErrors = {};
  const emailErr = validateEmail(email);
  const passwordErr = password ? null : 'Password is required';
  if (emailErr) fieldErrors.email = emailErr;
  if (passwordErr) fieldErrors.password = passwordErr;
  return { valid: Object.keys(fieldErrors).length === 0, fieldErrors };
}

export function validateRegisterForm({ fullName, email, password, confirmPassword }) {
  const fieldErrors = {};
  const fullNameErr = validateFullName(fullName);
  const emailErr = validateEmail(email);
  const passwordErr = validatePassword(password);
  if (fullNameErr) fieldErrors.fullName = fullNameErr;
  if (emailErr) fieldErrors.email = emailErr;
  if (passwordErr) fieldErrors.password = passwordErr;
  if (password && confirmPassword && password !== confirmPassword) {
    fieldErrors.confirmPassword = 'Passwords do not match';
  }
  return { valid: Object.keys(fieldErrors).length === 0, fieldErrors };
}

export function validateForgotPasswordForm({ email }) {
  const fieldErrors = {};
  const emailErr = validateEmail(email);
  if (emailErr) fieldErrors.email = emailErr;
  return { valid: Object.keys(fieldErrors).length === 0, fieldErrors };
}

export function validateOtpForm({ code }) {
  const fieldErrors = {};
  const codeErr = validateOtpCode(code);
  if (codeErr) fieldErrors.code = codeErr;
  return { valid: Object.keys(fieldErrors).length === 0, fieldErrors };
}

/** Validate extinguisher create/edit form (serial, location, type, size, dates, status). */
export function validateExtinguisherForm(form) {
  const fieldErrors = {};
  if (!String(form.serialNumber ?? '').trim()) fieldErrors.serialNumber = 'Serial number is required';
  if (!String(form.location ?? '').trim()) fieldErrors.location = 'Location is required';
  if (!form.type) fieldErrors.type = 'Type is required';
  if (!form.size) fieldErrors.size = 'Size is required';
  if (!form.expiryDate) fieldErrors.expiryDate = 'Expiry date is required';
  if (!form.status) fieldErrors.status = 'Status is required';
  return { valid: Object.keys(fieldErrors).length === 0, fieldErrors };
}

/** @deprecated use validateExtinguisherForm */
export const validateInventoryExtinguisherForm = validateExtinguisherForm;

export function validateResetPasswordForm({ newPassword, confirmPassword }) {
  const fieldErrors = {};
  const passwordErr = validatePassword(newPassword);
  if (passwordErr) fieldErrors.newPassword = passwordErr;
  if (newPassword && confirmPassword && newPassword !== confirmPassword) {
    fieldErrors.confirmPassword = 'Passwords do not match';
  }
  return { valid: Object.keys(fieldErrors).length === 0, fieldErrors };
}
