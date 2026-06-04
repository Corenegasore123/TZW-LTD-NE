/**
 * @file AuthBackLink.jsx
 * Consistent back navigation on secondary auth flows (forgot / reset password).
 */
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function AuthBackLink({ to = '/login', label = 'Back to sign in' }) {
  return (
    <Link
      to={to}
      className="auth-back-link group mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-400"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white transition group-hover:border-brand-200 group-hover:bg-brand-50 dark:border-slate-700 dark:bg-slate-800 dark:group-hover:border-brand-800 dark:group-hover:bg-brand-900/40">
        <ArrowLeft className="h-4 w-4" strokeWidth={2} />
      </span>
      {label}
    </Link>
  );
}
