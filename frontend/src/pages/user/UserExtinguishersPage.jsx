/**
 * End-user read-only extinguisher list.
 */
import { useEffect, useState } from 'react';
import { Flame, Search } from 'lucide-react';
import { useUserNav } from '../../hooks/useUserNav';
import DashboardLayout from '../../layouts/DashboardLayout';
import PageHeader from '../../components/ui/PageHeader';
import { listExtinguishers } from '../../api/extinguisherApi';
import { parseListResponse } from '../../utils/apiData';
import StatusBadge from '../../components/StatusBadge';
import { TableSkeleton } from '../../components/Skeleton';
import { formatExpiryDate } from '../../utils/userFormat';
import { formatExtinguisherType } from '../../constants/extinguisherTypes';

export default function UserExtinguishersPage() {
  const userNav = useUserNav();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    listExtinguishers({
      search: search || undefined,
      status: statusFilter || undefined,
      limit: 100,
      page: 1,
    })
      .then((envelope) => {
        const { rows } = parseListResponse(envelope, ['extinguishers']);
        setItems(rows);
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [search, statusFilter]);

  return (
    <DashboardLayout navItems={userNav}>
      <PageHeader
        badge="Equipment"
        title="Extinguishers"
        subtitle="View-only list of fire extinguishers registered to your account."
      />

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder="Search serial, location, type…"
            className="input-field pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input-field w-auto min-w-[180px]"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="expiring_soon">Expiring soon</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="p-6">
            <TableSkeleton />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <Flame className="h-10 w-10 text-slate-300" />
            <p className="mt-4 font-semibold text-slate-800 dark:text-slate-200">No extinguishers found</p>
            <p className="mt-1 text-sm text-slate-500">Equipment appears here once linked to your profile.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table-pro">
              <thead>
                <tr>
                  <th>Serial number</th>
                  <th>Location</th>
                  <th>Type</th>
                  <th>Size</th>
                  <th>Installation</th>
                  <th>Expiry</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((e) => (
                  <tr key={e.id}>
                    <td className="font-semibold text-slate-900 dark:text-white">{e.serialNumber || '—'}</td>
                    <td>{e.location || '—'}</td>
                    <td>{formatExtinguisherType(e.type)}</td>
                    <td>{e.size || e.capacity || '—'}</td>
                    <td className="whitespace-nowrap tabular-nums">{formatExpiryDate(e.installationDate)}</td>
                    <td className="whitespace-nowrap tabular-nums">{formatExpiryDate(e.expiryDate)}</td>
                    <td>
                      <StatusBadge status={e.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
        To schedule service, use the Maintenance section in the sidebar.
      </p>
    </DashboardLayout>
  );
}
