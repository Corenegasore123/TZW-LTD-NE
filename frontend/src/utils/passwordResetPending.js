/**
 * I stash email + OTP timing in sessionStorage while the user resets their password.
 */
import { OTP_EXPIRY_MS } from '../constants/otp';

const STORAGE_KEY = 'tzw_password_reset_pending';
const MAX_AGE_MS = 30 * 60 * 1000;

export { OTP_EXPIRY_MS };
export { OTP_EXPIRY_MINUTES, formatOtpCountdown } from '../constants/otp';

function readPending() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data?.email || Date.now() - (data.ts || 0) > MAX_AGE_MS) {
      clearPasswordResetPending();
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function setPasswordResetPending(email, meta = {}) {
  const now = Date.now();
  sessionStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      email: email.trim().toLowerCase(),
      ts: now,
      otpSentAt: now,
      emailSent: meta.emailSent !== false,
      devOtpCode: meta.devOtpCode || null,
    }),
  );
}

export function getPasswordResetMeta() {
  const data = readPending();
  return {
    emailSent: data?.emailSent !== false,
    devOtpCode: data?.devOtpCode || null,
  };
}

export function getPasswordResetEmail() {
  return readPending()?.email ?? null;
}

export function refreshPasswordResetOtpSentAt() {
  const data = readPending();
  if (!data) return;
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, otpSentAt: Date.now() }));
}

export function getPasswordResetOtpSentAt() {
  return readPending()?.otpSentAt ?? null;
}

export function clearPasswordResetPending() {
  sessionStorage.removeItem(STORAGE_KEY);
}

export function hasPasswordResetPending() {
  return Boolean(getPasswordResetEmail());
}
