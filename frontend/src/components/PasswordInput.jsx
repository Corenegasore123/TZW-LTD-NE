import { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

export default function PasswordInput({
  id = 'password',
  label,
  value,
  onChange,
  required = true,
  minLength,
  placeholder = 'Enter your password',
  autoComplete = 'current-password',
  labelClassName = 'auth-label',
  error,
  showIcon = true,
  variant = 'auth',
}) {
  const [visible, setVisible] = useState(false);
  const isDashboard = variant === 'dashboard';

  return (
    <div className={isDashboard ? 'block text-sm' : 'auth-field'}>
      {label && (
        <label htmlFor={id} className={labelClassName}>
          {label}
          {required && <span className="text-brand-500" aria-hidden> *</span>}
        </label>
      )}
      <div className="relative">
        {showIcon && (
          <Lock className="auth-input-icon" strokeWidth={1.75} aria-hidden />
        )}
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          required={required}
          minLength={minLength}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className={[
            isDashboard ? 'input-field mt-1 pr-11' : 'auth-input',
            !isDashboard && showIcon ? 'auth-input--icon' : '',
            !isDashboard ? 'pr-11' : '',
            isDashboard ? 'pr-11' : '',
            error && !isDashboard ? 'auth-input-error' : '',
            error && isDashboard ? 'border-red-500' : '',
          ].filter(Boolean).join(' ')}
          value={value}
          onChange={onChange}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setVisible((v) => !v)}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="auth-field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
