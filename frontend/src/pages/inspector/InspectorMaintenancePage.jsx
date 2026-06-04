import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Wrench } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/ui/PageHeader';
import { useInspectorNav } from '../../hooks/useInspectorNav';
import { listMaintenance } from '../../api/maintenanceApi';
import { parseListResponse } from '../../utils/apiData';
import StatusBadge from '../../components/StatusBadge';
import { TableSkeleton } from '../../components/Skeleton';
import { formatDateTime } from '../../utils/userFormat';

const TYPE_LABELS = {
  inspection: 'Inspection',
  recharge: 'Recharge',
  replacement: 'Replacement',
};

export default function InspectorMaintenancePage() {
  const navItems = useInspectorNav();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listMaintenance({ limit: 100 })
      .then((res) => {
        setRecords(parseListResponse(res, ['records', 'maintenance', 'logs']).rows);
      })
      .catch(() => setRecords([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Maintenance" subtitle="Service requests and scheduled work" navItems={navItems}>
      <PageHeader
        badge="Inspector portal"
        title="Maintenance"
        subtitle="View and manage maintenance appointments."
      />

      <div className="mb-6 flex justify-end">
        <Link to="/inspector/maintenance/new" className="btn-primary">
          <Plus className="h-4 w-4" />
          Schedule maintenance
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="p-6">
            <TableSkeleton />
          </div>
        ) : records.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <Wrench className="h-10 w-10 text-slate-300" />
            <p className="mt-4 font-medium text-slate-700 dark:text-slate-200">No maintenance records</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {records.map((r) => (
              <div key={r.id} className="flex flex-wrap items-start justify-between gap-4 px-6 py-4">
                <div>
                  <p className="font-semibold capitalize text-slate-900 dark:text-white">
                    {TYPE_LABELS[r.type] || r.type}
                  </p>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {r.technicianNotes || r.description || 'No notes'}
                  </p>
                  {r.scheduledDate && (
                    <p className="mt-2 text-xs text-slate-400">
                      Scheduled {formatDateTime(r.scheduledDate)}
                    </p>
                  )}
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
