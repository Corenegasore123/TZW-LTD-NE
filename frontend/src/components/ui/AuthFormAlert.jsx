/**
 * @file AuthFormAlert.jsx
 * Inline error banner for auth form submissions.
 */
import { AlertCircle } from 'lucide-react';

export default function AuthFormAlert({ message, variant = 'error' }) {
  if (!message) return null;

  const isError = variant === 'error';

  return (
    <div
      role="alert"
      className={
        isError
          ? 'auth-alert auth-alert--error'
          : 'auth-alert auth-alert--info'
      }
    >
      <AlertCircle className="auth-alert-icon" aria-hidden strokeWidth={1.75} />
      <p>{message}</p>
    </div>
  );
}
