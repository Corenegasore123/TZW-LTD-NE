import { useOtpCountdown } from './useOtpCountdown';
import { getAccountVerifySentAt } from '../utils/accountVerifyPending';

export function useAccountVerifyCountdown() {
  return useOtpCountdown(getAccountVerifySentAt);
}
