/**
 * End-user view of emails sent to their account (notification delivery log).
 */
import { useCallback, useEffect, useState } from 'react';
import { Bell, Mail } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/ui/PageHeader';
import { useUserNav } from '../../hooks/useUserNav';
import { useFormNotify } from '../../hooks/useFormNotify';
import { listNotifications } from '../../api/notificationApi';
import { unwrapList } from '../../utils/apiData';
import { TableSkeleton } from '../../components/Skeleton';
import StatusBadge from '../../components/StatusBadge';
import { formatDateTime } from '../../utils/userFormat';

export default function UserNotificationsPage() {
  const userNav = useUserNav();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const { notifyError } = useFormNotify();

  const load = useCallback(() => {
    setLoading(true);
    listNotifications({ limit: 50 })
      .then((res) => setNotifications(unwrapList(res, ['notifications', 'logs'])))
      .catch((err) => {
        setNotifications([]);
        notifyError(err, 'Failed to load notifications');
      })
      .finally(() => setLoading(false));
  }, [notifyError]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <DashboardLayout navItems={userNav}>
      <PageHeader
        badge="Your account"
        title="Email notifications"
        subtitle="Copies of emails sent to you by TZW (login codes, reminders, alerts)."
      />

      <div className="card overflow-x-auto">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : notifications.length === 0 ? (
          <div className="py-16 text-center">
            <Bell className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">No emails logged for your address yet.</p>
          </div>
        ) : (
          <table className="data-table-pro">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Status</th>
                <th>Sent</th>
              </tr>
            </thead>
            <tbody>
              {notifications.map((n) => (
                <tr key={n.id}>
                  <td>
                    <span className="inline-flex items-center gap-2 font-medium">
                      <Mail className="h-4 w-4 text-slate-400" />
                      {n.title || n.subject}
                    </span>
                  </td>
                  <td>
                    <StatusBadge status={n.status} />
                  </td>
                  <td className="text-sm text-slate-500">{formatDateTime(n.sentAt || n.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </DashboardLayout>
  );
}
