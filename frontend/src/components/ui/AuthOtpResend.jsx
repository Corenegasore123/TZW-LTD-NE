/**
 * Resend OTP control — enabled only after the cooldown (default 90 seconds).
 */
import { OTP_RESEND_COOLDOWN_SECONDS } from '../../constants/otp';

export default function AuthOtpResend({
  onResend,
  resending,
  cooldown,
  expired = false,
  children,
}) {
  if (!cooldown.canResend) {
    return (
      <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400" role="status">
        {expired ? 'Your code has expired. ' : 'Did not receive the email? '}
        Resend available in{' '}
        <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200">
          {cooldown.formatted}
        </span>
        {' '}
        <span className="text-slate-400">({OTP_RESEND_COOLDOWN_SECONDS}s cooldown)</span>
      </p>
    );
  }

  return (
    <div className="mt-4 text-center text-sm">
      {expired ? (
        <p className="text-slate-600 dark:text-slate-400">Your code has expired.</p>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Did not receive the email?
        </p>
      )}
      <button
        type="button"
        className="auth-link-muted mt-2 font-semibold text-brand-600 dark:text-brand-400"
        disabled={resending}
        onClick={onResend}
      >
        {resending ? 'Sending…' : expired ? 'Send a new code' : 'Resend code'}
      </button>
      {children}
    </div>
  );
}
