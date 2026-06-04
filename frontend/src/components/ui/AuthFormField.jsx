/**
 * @file AuthFormField.jsx
 * Labelled text input with optional leading icon for auth forms.
 */
export default function AuthFormField({
  id,
  label,
  icon: Icon,
  type = 'text',
  required,
  value,
  onChange,
  placeholder,
  error,
  autoComplete,
}) {
  const inputClass = [
    'auth-input',
    Icon ? 'auth-input--icon' : '',
    error ? 'auth-input-error' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className="auth-field">
      <label htmlFor={id} className="auth-label">
        {label}
        {required && <span className="text-brand-500" aria-hidden> *</span>}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            className="auth-input-icon"
            strokeWidth={1.75}
            aria-hidden
          />
        )}
        <input
          id={id}
          type={type}
          required={required}
          placeholder={placeholder}
          className={inputClass}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="auth-field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
