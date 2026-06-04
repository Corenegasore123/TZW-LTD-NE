/**
 * @file AuthOtpTimer.jsx
 * Countdown line shown under OTP inputs (5-minute expiry).
 */
import { OTP_EXPIRY_MINUTES } from '../../constants/otp';

export default function AuthOtpTimer({ formatted, expired }) {
  if (expired) {
    return (
      <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400" role="status">
        Code expired. Request a new code to continue.
      </p>
    );
  }

  return (
    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400" role="status" aria-live="polite">
      Code expires in{' '}
      <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200">
        {formatted}
      </span>
      {' '}
      ({OTP_EXPIRY_MINUTES} minutes)
    </p>
  );
}
