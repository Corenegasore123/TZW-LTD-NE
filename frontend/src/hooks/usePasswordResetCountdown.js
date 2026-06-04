import { useOtpCountdown } from './useOtpCountdown';
import { getPasswordResetOtpSentAt } from '../utils/passwordResetPending';

export function usePasswordResetCountdown() {
  return useOtpCountdown(getPasswordResetOtpSentAt);
}
