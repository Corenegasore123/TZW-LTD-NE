import { AlertCircle, CheckCircle2 } from 'lucide-react';

const variants = {
  success: {
    wrap: 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-100',
    icon: CheckCircle2,
    iconClass: 'text-emerald-600 dark:text-emerald-400',
  },
  error: {
    wrap: 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-100',
    icon: AlertCircle,
    iconClass: 'text-red-600 dark:text-red-400',
  },
};

export default function DashboardAlert({ variant = 'error', message, onDismiss }) {
  if (!message) return null;
  const { wrap, icon: Icon, iconClass } = variants[variant];

  return (
    <div className={`mb-6 flex gap-3 rounded-xl border px-4 py-3 text-sm ${wrap}`} role="alert">
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconClass}`} aria-hidden />
      <p className="flex-1 leading-relaxed">{message}</p>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 text-xs font-semibold uppercase tracking-wide opacity-70 hover:opacity-100"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
