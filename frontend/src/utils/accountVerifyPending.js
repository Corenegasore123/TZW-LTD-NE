/**
 * Session state between register and account email verification.
 */
const STORAGE_KEY = 'tzw_account_verify_pending';
const MAX_AGE_MS = 30 * 60 * 1000;

function readPending() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data?.email || Date.now() - (data.ts || 0) > MAX_AGE_MS) {
      clearAccountVerifyPending();
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function setAccountVerifyPending(email, meta = {}) {
  sessionStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      email: email.trim().toLowerCase(),
      ts: Date.now(),
      emailSent: Boolean(meta.emailSent),
      devOtpCode: meta.devOtpCode || null,
    }),
  );
}

export function getAccountVerifyEmail() {
  return readPending()?.email ?? null;
}

export function getAccountVerifyMeta() {
  const data = readPending();
  return {
    emailSent: Boolean(data?.emailSent),
    devOtpCode: data?.devOtpCode || null,
  };
}

export function clearAccountVerifyPending() {
  sessionStorage.removeItem(STORAGE_KEY);
}
