import * as authApi from '../api/authApi';
import { unwrapAuthPayload } from './authResponse';
import { normalizeEmail } from './formValidation';
import { setAccountVerifyPending } from './accountVerifyPending';

/**
 * Stores verify state and navigates to /verify-account (email in query as fallback).
 * @param {import('react-router-dom').NavigateFunction} navigate
 * @param {string} email
 * @param {{ fromLogin?: boolean, emailSent?: boolean, resend?: boolean }} [options]
 */
export async function redirectToEmailVerification(navigate, email, options = {}) {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;

  let meta = {
    fromLogin: options.fromLogin !== false,
    emailSent: Boolean(options.emailSent),
  };

  if (options.resend !== false) {
    try {
      const res = await authApi.resendAccountVerifyOtp(normalized);
      const payload = unwrapAuthPayload(res);
      meta = {
        ...meta,
        emailSent: Boolean(payload.emailSent),
      };
    } catch {
      /* Keep meta from login/register; user can resend on the verify page */
    }
  }

  setAccountVerifyPending(normalized, meta);
  navigate(`/verify-account?email=${encodeURIComponent(normalized)}`, { replace: true });
  return true;
}
