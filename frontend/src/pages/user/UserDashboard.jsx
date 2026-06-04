/**
 * End-user home — equipment summary from live API data.
 */
import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Flame } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useUserNav } from '../../hooks/useUserNav';
import DashboardLayout from '../../layouts/DashboardLayout';
import { listExtinguishers } from '../../api/extinguisherApi';
import { parseListResponse } from '../../utils/apiData';
import StatusBadge from '../../components/StatusBadge';
import { TableSkeleton } from '../../components/Skeleton';
import StatCard from '../../components/ui/StatCard';
import PageHeader from '../../components/ui/PageHeader';
import { formatExpiryDate } from '../../utils/userFormat';
import { formatExtinguisherType } from '../../constants/extinguisherTypes';

const REFRESH_MS = 90_000;

export default function UserDashboard() {
  const userNav = useUserNav();
  const [extinguishers, setExtinguishers] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    listExtinguishers({ limit: 50, page: 1 })
      .then((envelope) => {
        const { rows } = parseListResponse(envelope, ['extinguishers']);
        setExtinguishers(rows);
      })
      .catch(() => setExtinguishers([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  const active = extinguishers.filter((e) => e.status === 'active').length;
  const attention = extinguishers.filter((e) => e.status === 'expiring_soon' || e.status === 'expired').length;

  return (
    <DashboardLayout navItems={userNav}>
      <PageHeader
        badge="User portal"
        title="Safety dashboard"
        subtitle="Overview of equipment on your account. Use Extinguishers to browse and Maintenance to request service."
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-2">
        <Link to="/user/extinguishers" className="block">
          <StatCard label="Registered units" value={extinguishers.length} icon={Flame} accent="brand" hint={`${active} active`} />
        </Link>
        <StatCard
          label="Needs attention"
          value={attention}
          icon={AlertTriangle}
          accent={attention > 0 ? 'amber' : 'green'}
          hint={attention > 0 ? 'Check expiry dates' : 'All clear'}
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/60 px-6 py-4 dark:border-slate-800 dark:bg-slate-800/30">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Recent equipment</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {!loading && `${Math.min(extinguishers.length, 8)} of ${extinguishers.length} shown`}
            </p>
          </div>
          <Link to="/user/extinguishers" className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400">
            Extinguishers →
          </Link>
        </div>

        {loading ? (
          <div className="p-6">
            <TableSkeleton />
          </div>
        ) : extinguishers.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <Flame className="h-10 w-10 text-slate-300 dark:text-slate-600" />
            <p className="mt-4 font-semibold text-slate-800 dark:text-slate-200">No extinguishers registered</p>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Contact your safety provider to register equipment against your account.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table-pro">
              <thead>
                <tr>
                  <th>Serial</th>
                  <th>Location</th>
                  <th>Type</th>
                  <th>Expiry</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {extinguishers.slice(0, 8).map((e) => (
                  <tr key={e.id}>
                    <td className="font-semibold text-slate-900 dark:text-white">{e.serialNumber || '—'}</td>
                    <td>{e.location || '—'}</td>
                    <td>{formatExtinguisherType(e.type)}</td>
                    <td className="whitespace-nowrap tabular-nums">{formatExpiryDate(e.expiryDate)}</td>
                    <td><StatusBadge status={e.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {attention > 0 && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/80 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="text-sm">
            <p className="font-semibold text-amber-900 dark:text-amber-100">
              {attention} unit{attention > 1 ? 's' : ''} approaching or past expiry
            </p>
            <p className="mt-1 text-amber-800/90 dark:text-amber-200/80">
              Request maintenance from the sidebar when service is needed.
            </p>
            <Link to="/user/maintenance" className="mt-3 inline-block text-sm font-semibold text-amber-800 underline dark:text-amber-300">
              Request maintenance →
            </Link>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
