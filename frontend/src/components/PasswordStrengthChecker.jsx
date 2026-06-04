import { useMemo } from 'react';
import { Check, X } from 'lucide-react';
import { checkPasswordStrength } from '../utils/passwordStrength';

const BAR_COLORS = [
  'bg-slate-200 dark:bg-slate-700',
  'bg-red-500',
  'bg-orange-500',
  'bg-amber-500',
  'bg-emerald-500',
];

export default function PasswordStrengthChecker({ password = '', confirmPassword = '' }) {
  const { checks, strengthLabel, strengthLevel, allPassed } = useMemo(
    () => checkPasswordStrength(password),
    [password],
  );

  const show = password.length > 0;
  const confirmTouched = confirmPassword.length > 0;
  const passwordsMatch = password === confirmPassword;

  if (!show && !confirmTouched) return null;

  return (
    <div
      className="rounded-xl border border-slate-200/90 bg-slate-50 px-4 py-3.5 text-sm ring-1 ring-slate-900/[0.03] dark:border-slate-600 dark:bg-slate-800/60 dark:ring-white/[0.04]"
      aria-live="polite"
    >
      {show && (
        <>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="font-medium text-slate-700 dark:text-slate-300">Password strength</span>
            {strengthLabel && (
              <span
                className={`text-xs font-semibold uppercase tracking-wide ${
                  strengthLevel >= 4
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : strengthLevel >= 3
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-red-600 dark:text-red-400'
                }`}
              >
                {strengthLabel}
              </span>
            )}
          </div>
          <div className="mb-3 flex gap-1">
            {[1, 2, 3, 4].map((segment) => (
              <div
                key={segment}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  strengthLevel >= segment ? BAR_COLORS[strengthLevel] : BAR_COLORS[0]
                }`}
              />
            ))}
          </div>
          <ul className="space-y-1.5">
            {checks.map(({ id, label, passed }) => (
              <li key={id} className="flex items-start gap-2">
                {passed ? (
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
                ) : (
                  <X className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden />
                )}
                <span className={passed ? 'text-slate-700 dark:text-slate-300' : 'text-slate-500 dark:text-slate-400'}>
                  {label}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {confirmTouched && (
        <p
          className={`mt-3 flex items-center gap-2 border-t border-slate-200 pt-3 dark:border-slate-700 ${
            passwordsMatch ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
          }`}
        >
          {passwordsMatch ? (
            <>
              <Check className="h-4 w-4 shrink-0" aria-hidden />
              Passwords match
            </>
          ) : (
            <>
              <X className="h-4 w-4 shrink-0" aria-hidden />
              Passwords do not match
            </>
          )}
        </p>
      )}

      {show && !allPassed && (
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Complete all requirements before creating your account.
        </p>
      )}
    </div>
  );
}
