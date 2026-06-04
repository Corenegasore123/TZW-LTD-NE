/**
 * Live countdown for OTP expiry — ticks every second until zero.
 * @param {() => number|null} getSentAt - Returns OTP issue timestamp (ms) or null
 */
import { useCallback, useEffect, useState } from 'react';
import { formatOtpCountdown, OTP_EXPIRY_MS } from '../constants/otp';

export function useOtpCountdown(getSentAt) {
  const getSecondsLeft = useCallback(() => {
    const sentAt = getSentAt();
    if (!sentAt) return 0;
    const remainingMs = OTP_EXPIRY_MS - (Date.now() - sentAt);
    return Math.max(0, Math.ceil(remainingMs / 1000));
  }, [getSentAt]);

  const [secondsLeft, setSecondsLeft] = useState(() => getSecondsLeft());

  const sync = useCallback(() => {
    setSecondsLeft(getSecondsLeft());
  }, [getSecondsLeft]);

  useEffect(() => {
    sync();
    const id = setInterval(sync, 1000);
    return () => clearInterval(id);
  }, [sync]);

  return {
    secondsLeft,
    expired: secondsLeft <= 0,
    formatted: formatOtpCountdown(secondsLeft),
    refresh: sync,
  };
}
