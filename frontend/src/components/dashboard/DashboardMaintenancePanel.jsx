/**
 * Recent maintenance snippet for role dashboards.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wrench } from 'lucide-react';
import { listMaintenance } from '../../api/maintenanceApi';
import { parseListResponse } from '../../utils/apiData';
import StatusBadge from '../StatusBadge';
import { TableSkeleton } from '../Skeleton';
import { formatDateTime } from '../../utils/userFormat';

const TYPE_LABELS = {
  inspection: 'Inspection',
  recharge: 'Recharge',
  replacement: 'Replacement',
};

/**
 * @param {object} props
 * @param {string} props.viewAllHref
 * @param {string} [props.title]
 * @param {string} [props.customerId] - filter to end-user requests
 * @param {number} [props.limit]
 */
export default function DashboardMaintenancePanel({
  viewAllHref,
  title = 'Recent maintenance',
  customerId,
  limit = 5,
}) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    const query = { limit: 20 };
    if (customerId) query.customerId = customerId;
    listMaintenance(query)
      .then((res) => {
        const { rows } = parseListResponse(res, ['records', 'maintenance', 'logs']);
        setRecords(rows.slice(0, limit));
      })
      .catch(() => setRecords([]))
      .finally(() => setLoading(false));
  }, [customerId, limit]);

  useEffect(() => {
    load();
    const id = setInterval(load, 30_000);
    return () => clearInterval(id);
  }, [load]);

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-700">
        <div className="flex items-center gap-2">
          <Wrench className="h-5 w-5 text-brand-600" />
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
        </div>
        <Link to={viewAllHref} className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400">
          View all →
        </Link>
      </div>

      {loading ? (
        <TableSkeleton rows={3} />
      ) : records.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
          No maintenance activity yet.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {records.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div>
                <p className="font-medium text-slate-900 dark:text-white">
                  {r.serialNumber || TYPE_LABELS[r.serviceType || r.type] || 'Service'}
                </p>
                <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                  {r.location || r.actionTaken || r.technicianNotes || r.description || '—'}
                </p>
                {r.scheduledDate && (
                  <p className="mt-1 text-xs text-slate-400">
                    Scheduled {formatDateTime(r.scheduledDate)}
                  </p>
                )}
                {r.maintenanceDate && !r.scheduledDate && (
                  <p className="mt-1 text-xs text-slate-400">
                    Serviced {formatDateTime(r.maintenanceDate)}
                  </p>
                )}
              </div>
              <StatusBadge status={r.status} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
