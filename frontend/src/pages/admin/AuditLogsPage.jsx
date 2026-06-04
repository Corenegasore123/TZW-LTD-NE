import { useEffect, useState } from 'react';
import { ScrollText } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/ui/PageHeader';
import DashboardAlert from '../../components/ui/DashboardAlert';
import { useAdminNav } from '../../hooks/useAdminNav';
import { useFormNotify } from '../../hooks/useFormNotify';
import * as authApi from '../../api/authApi';
import { unwrapList } from '../../utils/apiData';
import { TableSkeleton } from '../../components/Skeleton';
import { formatDateTime } from '../../utils/userFormat';

export default function AuditLogsPage() {
  const navItems = useAdminNav();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const { alert, clearAlert, notifyError } = useFormNotify();

  useEffect(() => {
    authApi
      .getAuditLogs()
      .then((res) => setLogs(unwrapList(res, ['logs'])))
      .catch((err) => {
        setLogs([]);
        notifyError(err, 'Failed to load audit log');
      })
      .finally(() => setLoading(false));
  }, [notifyError]);

  return (
    <DashboardLayout navItems={navItems}>
      <PageHeader
        badge="Admin portal"
        title="Audit trail"
        subtitle="Email and system events from notification-service delivery logs."
      />

      <DashboardAlert variant={alert?.variant} message={alert?.message} onDismiss={clearAlert} />

      <div className="card overflow-x-auto">
        {loading ? (
          <div className="p-6">
            <TableSkeleton />
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
            <ScrollText className="h-10 w-10 text-slate-300" />
            <p className="mt-4 text-base font-semibold text-slate-800 dark:text-slate-200">No audit events yet</p>
            <p className="mt-1 text-sm text-slate-500">Activity appears when emails are sent through the platform.</p>
          </div>
        ) : (
          <table className="data-table-pro">
            <thead>
              <tr>
                <th>Action</th>
                <th>User</th>
                <th>Entity</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="font-medium text-slate-900 dark:text-white">{l.action}</td>
                  <td>{l.user?.fullName || l.user?.email || '—'}</td>
                  <td>{l.entity || '—'}</td>
                  <td className="whitespace-nowrap text-slate-600 dark:text-slate-400">
                    {formatDateTime(l.createdAt)}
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
