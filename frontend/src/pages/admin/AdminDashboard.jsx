/**
 * @file AdminDashboard.jsx
 * Admin operations overview — live data from reporting-service.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, ClipboardCheck, ShieldAlert, TrendingUp } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardAlert from '../../components/ui/DashboardAlert';
import Skeleton from '../../components/Skeleton';
import StatCard from '../../components/ui/StatCard';
import PageHeader from '../../components/ui/PageHeader';
import ChartCard from '../../components/ui/ChartCard';
import { getDashboardSummary } from '../../api/reportApi';
import { useChartTheme } from '../../hooks/useChartTheme';
import { useFormNotify } from '../../hooks/useFormNotify';
import { useAdminNav } from '../../hooks/useAdminNav';
import { formatExtinguisherType } from '../../constants/extinguisherTypes';

const PIE_COLORS = ['#e63946', '#0f3460', '#2dc653', '#ffc107', '#6c757d', '#457b9d'];
const REFRESH_MS = 90_000;

function formatStatusLabel(key) {
  return String(key).replace(/_/g, ' ');
}

export default function AdminDashboard() {
  const navItems = useAdminNav();
  const { colors: chartColors, tooltipStyle: chartTooltipStyle, axisProps: chartAxisProps } =
    useChartTheme();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const { alert, clearAlert, notifyError } = useFormNotify();

  const loadSummary = useCallback(() => {
    getDashboardSummary()
      .then((res) => setSummary(res.data ?? res))
      .catch((err) => notifyError(err, 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, [notifyError]);

  useEffect(() => {
    loadSummary();
    const id = setInterval(loadSummary, REFRESH_MS);
    return () => clearInterval(id);
  }, [loadSummary]);

  const ext = summary?.extinguishers || {};
  const insp = summary?.inspections || {};
  const typeData = Object.entries(ext.byType || {}).map(([name, value]) => ({
    name: formatExtinguisherType(name),
    value,
  }));
  const statusData = Object.entries(ext.byStatus || {}).map(([name, value]) => ({
    name: formatStatusLabel(name),
    value,
  }));
  const complianceData = [
    { name: 'Active', value: ext.active ?? 0 },
    { name: 'Expired', value: ext.expired ?? 0 },
    { name: 'Expiring (30d)', value: ext.expiringWithin30Days ?? 0 },
  ].filter((d) => d.value > 0);
  const inspectionBar = [
    { label: 'Scheduled', count: insp.scheduled || 0 },
    { label: 'Completed', count: insp.completed || 0 },
    { label: 'Overdue', count: insp.overdue || 0 },
  ];

  return (
    <DashboardLayout navItems={navItems}>
      <PageHeader
        badge="Admin portal"
        title="Operations overview"
        subtitle="Live KPIs from extinguisher, inspection, and maintenance services."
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
          <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link to="/admin/extinguishers" className="block transition hover:opacity-95">
              <StatCard label="Total extinguishers" value={summary?.totals?.extinguishers ?? 0} icon={Flame} accent="red" hint="View inventory" />
            </Link>
            <Link to="/admin/reports" className="block transition hover:opacity-95">
              <StatCard label="Compliance rate" value={`${ext.complianceRatePercent ?? 0}%`} icon={TrendingUp} accent="green" hint="Active / total" />
            </Link>
            <Link to="/admin/extinguishers" className="block transition hover:opacity-95">
              <StatCard label="Expired units" value={ext.expired ?? 0} icon={ShieldAlert} accent="amber" hint="Requires action" />
            </Link>
            <Link to="/admin/inspections" className="block transition hover:opacity-95">
              <StatCard label="Pending inspections" value={(insp.scheduled || 0) + (insp.overdue || 0)} icon={ClipboardCheck} accent="blue" hint="Scheduled + overdue" />
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard title="Inspections" description="Live counts from inspection-service">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={inspectionBar}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
                  <XAxis dataKey="label" {...chartAxisProps} />
                  <YAxis {...chartAxisProps} allowDecimals={false} />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Bar dataKey="count" fill={chartColors.primary} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Extinguishers by type" description="Live inventory mix">
              {typeData.length === 0 ? (
                <p className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">No extinguisher data yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={typeData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                      {typeData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={chartTooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            <ChartCard title="Status distribution" description="Operational status (live)">
              {statusData.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-500">No status breakdown yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={statusData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                    <XAxis type="number" {...chartAxisProps} />
                    <YAxis type="category" dataKey="name" width={110} {...chartAxisProps} />
                    <Tooltip contentStyle={chartTooltipStyle} />
                    <Bar dataKey="value" fill={chartColors.primary} radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            <ChartCard title="Compliance snapshot" description="Active, expired, and expiring soon">
              {complianceData.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-500">No compliance data yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={complianceData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                    <XAxis dataKey="name" {...chartAxisProps} />
                    <YAxis {...chartAxisProps} allowDecimals={false} />
                    <Tooltip contentStyle={chartTooltipStyle} />
                    <Bar dataKey="value" fill="#2dc653" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
