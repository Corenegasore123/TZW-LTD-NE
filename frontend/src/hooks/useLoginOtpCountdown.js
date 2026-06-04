import { useOtpCountdown } from './useOtpCountdown';
import { getLoginOtpSentAt } from '../utils/loginOtpPending';

export function useLoginOtpCountdown() {
  return useOtpCountdown(getLoginOtpSentAt);
}
