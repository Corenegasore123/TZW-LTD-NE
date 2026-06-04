/**
 * Countdown until the user may request another OTP (90 seconds after last send).
 * @param {() => number|null} getSentAt - Returns OTP issue timestamp (ms) or null
 */
import { useCallback, useEffect, useState } from 'react';
import { formatOtpCountdown, OTP_RESEND_COOLDOWN_MS } from '../constants/otp';

export function useOtpResendCooldown(getSentAt) {
  const getSecondsUntilResend = useCallback(() => {
    const sentAt = getSentAt();
    if (!sentAt) return 0;
    const remainingMs = OTP_RESEND_COOLDOWN_MS - (Date.now() - sentAt);
    return Math.max(0, Math.ceil(remainingMs / 1000));
  }, [getSentAt]);

  const [secondsUntilResend, setSecondsUntilResend] = useState(() => getSecondsUntilResend());

  const sync = useCallback(() => {
    setSecondsUntilResend(getSecondsUntilResend());
  }, [getSecondsUntilResend]);

  useEffect(() => {
    sync();
    const id = setInterval(sync, 1000);
    return () => clearInterval(id);
  }, [sync]);

  return {
    secondsUntilResend,
    canResend: secondsUntilResend <= 0,
    formatted: formatOtpCountdown(secondsUntilResend),
    refresh: sync,
  };
}
