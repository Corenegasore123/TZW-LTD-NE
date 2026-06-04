import { AlertTriangle, LogOut, Info } from 'lucide-react';

/**
 * Reusable confirmation overlay for destructive or important actions.
 * variant: danger (delete), warning (logout), info (neutral confirm).
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  const styles = {
    danger: {
      iconBg: 'bg-red-100 dark:bg-red-950/50',
      icon: AlertTriangle,
      iconClass: 'text-red-600 dark:text-red-400',
      confirmClass: 'btn-primary bg-red-600 hover:bg-red-700 focus:ring-red-500',
    },
    warning: {
      iconBg: 'bg-amber-100 dark:bg-amber-950/50',
      icon: LogOut,
      iconClass: 'text-amber-700 dark:text-amber-400',
      confirmClass: 'btn-primary bg-amber-600 hover:bg-amber-700 focus:ring-amber-500',
    },
    info: {
      iconBg: 'bg-slate-100 dark:bg-slate-800',
      icon: Info,
      iconClass: 'text-slate-600 dark:text-slate-400',
      confirmClass: 'btn-primary',
    },
  };

  const style = styles[variant] || styles.danger;
  const Icon = style.icon;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
      <button type="button" className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onCancel} aria-label="Cancel" />
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-full ${style.iconBg}`}>
          <Icon className={`h-5 w-5 ${style.iconClass}`} aria-hidden />
        </div>
        <h2 id="confirm-dialog-title" className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{message}</p>
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onCancel} disabled={loading} className="btn-secondary flex-1">
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} disabled={loading} className={`${style.confirmClass} flex-1`}>
            {loading ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
