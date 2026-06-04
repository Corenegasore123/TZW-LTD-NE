/**
 * In-progress two-factor login — email + OTP sent time only (no password stored).
 */
const STORAGE_KEY = 'tzw_login_otp_pending';
const MAX_AGE_MS = 15 * 60 * 1000;

function readPending() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data?.email || Date.now() - (data.ts || 0) > MAX_AGE_MS) {
      clearLoginOtpPending();
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

/**
 * @param {string} email
 * @param {{ emailSent?: boolean, devOtpCode?: string|null }} [meta]
 */
export function setLoginOtpPending(email, meta = {}) {
  const now = Date.now();
  sessionStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      email: String(email).trim().toLowerCase(),
      ts: now,
      otpSentAt: now,
      emailSent: Boolean(meta.emailSent),
      devOtpCode: meta.devOtpCode || null,
    }),
  );
}

export function getLoginOtpMeta() {
  const data = readPending();
  if (!data) return { emailSent: false, devOtpCode: null };
  return {
    emailSent: Boolean(data.emailSent),
    devOtpCode: data.devOtpCode || null,
  };
}

export function getLoginOtpEmail() {
  return readPending()?.email ?? null;
}

export function getLoginOtpSentAt() {
  return readPending()?.otpSentAt ?? null;
}

export function clearLoginOtpPending() {
  sessionStorage.removeItem(STORAGE_KEY);
}
