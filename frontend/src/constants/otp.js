/**
 * OTP expiry — must match auth-service OTP_EXPIRY_MS (5 minutes).
 */
export const OTP_EXPIRY_MINUTES = 5;
export const OTP_EXPIRY_MS = OTP_EXPIRY_MINUTES * 60 * 1000;

/** mm:ss for countdown labels on auth OTP screens */
export function formatOtpCountdown(secondsLeft) {
  const m = Math.floor(secondsLeft / 60);
  const s = secondsLeft % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
