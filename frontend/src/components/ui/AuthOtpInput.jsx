/**
 * @file AuthOtpInput.jsx
 * Six-digit OTP field — monospace, wide tracking, numeric keyboard on mobile.
 */
import AuthOtpTimer from './AuthOtpTimer';

export default function AuthOtpInput({
  value,
  onChange,
  error,
  id = 'otp',
  countdown,
  disabled,
}) {
  const inputDisabled = disabled || countdown?.expired;

  return (
    <div className="auth-field">
      <label htmlFor={id} className="auth-label">
        Verification code
        <span className="text-brand-500" aria-hidden> *</span>
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        required
        disabled={inputDisabled}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        placeholder="· · · · · ·"
        className={`auth-otp-input ${error ? 'auth-input-error' : ''} ${inputDisabled ? 'opacity-60' : ''}`}
        aria-invalid={error ? 'true' : undefined}
      />
      <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        Enter the 6-digit code from your email.
      </p>
      {countdown && (
        <AuthOtpTimer formatted={countdown.formatted} expired={countdown.expired} />
      )}
      {error && (
        <p className="auth-field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
