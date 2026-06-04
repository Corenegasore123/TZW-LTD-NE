/**
 * Inspector home — pending inspections and live fleet stats.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, Flame, AlertTriangle, CalendarPlus, Wrench } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardAlert from '../../components/ui/DashboardAlert';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import ChartCard from '../../components/ui/ChartCard';
import Skeleton from '../../components/Skeleton';
import StatusBadge from '../../components/StatusBadge';
import { useInspectorNav } from '../../hooks/useInspectorNav';
import { useFormNotify } from '../../hooks/useFormNotify';
import { listInspections, listPendingInspections } from '../../api/inspectionApi';
import { getDashboardSummary } from '../../api/reportApi';
import { useChartTheme } from '../../hooks/useChartTheme';
import { parseListResponse } from '../../utils/apiData';

const REFRESH_MS = 90_000;

export default function InspectorDashboard() {
  const navItems = useInspectorNav();
  const { colors: chartColors, tooltipStyle: chartTooltipStyle, axisProps: chartAxisProps } =
    useChartTheme();
  const [pending, setPending] = useState([]);
  const [counts, setCounts] = useState({ scheduled: 0, completed: 0, overdue: 0 });
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const { alert, clearAlert, notifyError } = useFormNotify();

  const load = useCallback(() => {
    Promise.all([
      listPendingInspections({ limit: 10 }),
      listInspections({ limit: 500 }),
      getDashboardSummary(),
    ])
      .then(([pendingRes, allRes, dashRes]) => {
        const pendingRows = parseListResponse(pendingRes, ['inspections']).rows;
        setPending(pendingRows);
        const all = parseListResponse(allRes, ['inspections']).rows;
        setCounts({
          scheduled: all.filter((i) => i.status === 'scheduled').length,
          completed: all.filter((i) => i.status === 'completed').length,
          overdue: all.filter((i) => i.status === 'overdue').length,
        });
        setSummary(dashRes.data ?? dashRes);
      })
      .catch((err) => notifyError(err, 'Failed to load inspector dashboard'))
      .finally(() => setLoading(false));
  }, [notifyError]);

  useEffect(() => {
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  const chartData = [
    { label: 'Scheduled', count: counts.scheduled },
    { label: 'Completed', count: counts.completed },
    { label: 'Overdue', count: counts.overdue },
  ];

  const ext = summary?.extinguishers || {};

  return (
    <DashboardLayout navItems={navItems}>
      <PageHeader
        badge="Inspector portal"
        title="Field operations"
        subtitle="Schedule inspections, complete checks, and log maintenance."
      />

      <DashboardAlert variant={alert?.variant} message={alert?.message} onDismiss={clearAlert} />

      {loading && !summary ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Link to="/inspector/inspections" className="block">
              <StatCard label="Pending / overdue" value={pending.length} icon={AlertTriangle} accent="amber" hint="Needs action" />
            </Link>
            <StatCard label="Scheduled" value={counts.scheduled} icon={ClipboardCheck} accent="blue" />
            <StatCard label="Completed" value={counts.completed} icon={ClipboardCheck} accent="green" />
            <Link to="/inspector/extinguishers" className="block">
              <StatCard label="Fleet size" value={summary?.totals?.extinguishers ?? 0} icon={Flame} accent="red" hint={`${ext.expired ?? 0} expired`} />
            </Link>
          </div>

          <div className="mb-8 grid gap-4 sm:grid-cols-2">
            <Link to="/inspector/inspections" className="card flex items-center gap-3 transition hover:shadow-md">
              <CalendarPlus className="h-8 w-8 text-brand-500" />
              <div>
                <p className="font-display font-semibold">Schedule inspection</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Book a new field visit</p>
              </div>
            </Link>
            <Link to="/inspector/maintenance/new" className="card flex items-center gap-3 transition hover:shadow-md">
              <Wrench className="h-8 w-8 text-brand-500" />
              <div>
                <p className="font-display font-semibold">Log maintenance</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Record work on equipment</p>
              </div>
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard title="Inspection workload" description="Live status breakdown">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
                  <XAxis dataKey="label" {...chartAxisProps} />
                  <YAxis {...chartAxisProps} allowDecimals={false} />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Bar dataKey="count" fill={chartColors.primary} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <div className="card">
              <h3 className="mb-4 font-display text-lg font-semibold">Attention required</h3>
              {pending.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">No pending inspections right now.</p>
              ) : (
                <ul className="divide-y divide-slate-200 dark:divide-slate-700">
                  {pending.slice(0, 6).map((row) => (
                    <li key={row.id} className="flex items-center justify-between py-3 text-sm">
                      <span className="font-medium">{row.serialNumber || row.extinguisherId?.slice(0, 8) || '—'}</span>
                      <StatusBadge status={row.status} />
                    </li>
                  ))}
                </ul>
              )}
              <Link to="/inspector/inspections" className="mt-4 inline-block text-sm font-semibold text-brand-500 hover:underline">
                Open inspections →
              </Link>
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
