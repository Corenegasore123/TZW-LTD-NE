/**
 * Staff view of email delivery log (notification-service via gateway).
 */
import { useCallback, useEffect, useState } from 'react';
import { Bell, Mail, Search } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardAlert from '../../components/ui/DashboardAlert';
import PageHeader from '../../components/ui/PageHeader';
import { useDashboardNav } from '../../hooks/useDashboardNav';
import { useAuth } from '../../contexts/AuthContext';
import { useFormNotify } from '../../hooks/useFormNotify';
import { listNotifications } from '../../api/notificationApi';
import { parseListResponse } from '../../utils/apiData';
import StatusBadge from '../../components/StatusBadge';
import { TableSkeleton } from '../../components/Skeleton';
import { formatDateTime } from '../../utils/userFormat';

export default function StaffNotificationsPage() {
  const navItems = useDashboardNav();
  const { isInspector } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const { alert, clearAlert, notifyError } = useFormNotify();

  const load = useCallback(() => {
    setLoading(true);
    clearAlert();
    listNotifications({ limit: 50 })
      .then((envelope) => {
        setNotifications(parseListResponse(envelope, ['notifications', 'logs']).rows);
      })
      .catch((err) => {
        setNotifications([]);
        notifyError(err, 'Failed to load notification log');
      })
      .finally(() => setLoading(false));
  }, [clearAlert, notifyError]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = notifications.filter((n) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      n.title?.toLowerCase().includes(term)
      || n.message?.toLowerCase().includes(term)
      || n.recipient?.toLowerCase().includes(term)
      || n.templateName?.toLowerCase().includes(term)
    );
  });

  return (
    <DashboardLayout navItems={navItems}>
      <PageHeader
        badge={isInspector ? 'Inspector portal' : 'Admin portal'}
        title="Notification log"
        subtitle="Outbound emails sent by notification-service (OTP, reminders, welcome)."
      />

      <DashboardAlert variant={alert?.variant} message={alert?.message} onDismiss={clearAlert} />

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder="Search subject, recipient, template…"
            className="input-field pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="card overflow-x-auto">
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-700">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Delivery log</h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {!loading && `${filtered.length} record${filtered.length === 1 ? '' : 's'}`}
          </p>
        </div>

        {loading ? (
          <div className="p-6">
            <TableSkeleton />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
            <Bell className="h-10 w-10 text-slate-300 dark:text-slate-600" />
            <p className="mt-4 text-base font-semibold text-slate-800 dark:text-slate-200">No emails logged yet</p>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Entries appear when login OTPs, welcome mail, or expiry reminders are sent.
            </p>
          </div>
        ) : (
          <table className="data-table-pro">
            <thead>
              <tr>
                <th>Channel</th>
                <th>Subject</th>
                <th>Recipient</th>
                <th>Template</th>
                <th>Status</th>
                <th>Sent</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((n) => (
                <tr key={n.id}>
                  <td>
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium dark:bg-slate-800">
                      <Mail className="h-3 w-3" />
                      Email
                    </span>
                  </td>
                  <td>
                    <p className="font-medium text-slate-900 dark:text-white">{n.title || n.subject}</p>
                    {n.message && n.message !== n.title && (
                      <p className="mt-0.5 max-w-md truncate text-xs text-slate-500">{n.message}</p>
                    )}
                  </td>
                  <td className="text-sm">{n.recipient || n.recipientEmail || '—'}</td>
                  <td className="font-mono text-xs text-slate-600 dark:text-slate-400">
                    {n.reminderType || n.templateName || '—'}
                  </td>
                  <td>
                    <StatusBadge status={n.status} />
                  </td>
                  <td className="whitespace-nowrap text-xs text-slate-500">
                    {formatDateTime(n.sentAt || n.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </DashboardLayout>
  );
}
