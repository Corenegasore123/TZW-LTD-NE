/**
 * @file ReportsPage.jsx
 * Reporting hub — inventory, inspection, compliance, maintenance with PDF/CSV export.
 */
import { useCallback, useEffect, useState } from 'react';
import { Download, FileText, Flame, ClipboardCheck, ShieldCheck, Wrench } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardAlert from '../../components/ui/DashboardAlert';
import PageHeader from '../../components/ui/PageHeader';
import ChartCard from '../../components/ui/ChartCard';
import { useFormNotify } from '../../hooks/useFormNotify';
import { useDashboardNav } from '../../hooks/useDashboardNav';
import {
  getInventoryReport,
  getInspectionsReport,
  getComplianceReport,
  getMaintenanceReport,
  exportReport,
} from '../../api/reportApi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useChartTheme } from '../../hooks/useChartTheme';
import Skeleton from '../../components/Skeleton';
import { unwrapList } from '../../utils/apiData';

const REPORT_TYPES = [
  { id: 'inventory', label: 'Inventory', icon: Flame, color: 'border-brand-500' },
  { id: 'inspection', label: 'Inspections', icon: ClipboardCheck, color: 'border-blue-500' },
  { id: 'compliance', label: 'Compliance', icon: ShieldCheck, color: 'border-emerald-500' },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench, color: 'border-amber-500' },
];

function breakdownRows(preview, keys = ['byType', 'byStatus', 'bySize', 'byLocation']) {
  for (const key of keys) {
    const block = preview?.[key];
    if (block && typeof block === 'object') {
      return Object.entries(block).map(([name, value]) => ({ name, value }));
    }
  }
  return [];
}

function tableRowsFromPreview(preview, activeType) {
  const list = unwrapList(preview, ['records', 'items', 'inspections', 'logs', 'maintenance']);
  if (list.length > 0) return list;

  if (activeType === 'compliance' && preview?.buckets) {
    return Object.entries(preview.buckets).map(([name, value]) => ({ bucket: name, count: value }));
  }

  const breakdown = breakdownRows(preview);
  if (breakdown.length > 0) {
    return breakdown.map((r) => ({ category: r.name, count: r.value }));
  }

  if (preview?.total != null) {
    return [{ metric: 'Total', value: preview.total }];
  }
  return [];
}

export default function ReportsPage() {
  const navItems = useDashboardNav();
  const { colors: chartColors, tooltipStyle: chartTooltipStyle, axisProps: chartAxisProps } =
    useChartTheme();
  const [activeType, setActiveType] = useState('inventory');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [preview, setPreview] = useState(null);
  const [previewRows, setPreviewRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState('');
  const { alert, clearAlert, notifySuccess, notifyError } = useFormNotify();

  const loadPreview = useCallback(
    async (type) => {
      setLoading(true);
      clearAlert();
      try {
        const params = {};
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;
        let res;
        if (type === 'inventory') {
          res = await getInventoryReport({ period: 'monthly', date: endDate || undefined });
        } else if (type === 'inspection') {
          res = await getInspectionsReport(params);
        } else if (type === 'compliance') {
          res = await getComplianceReport();
        } else {
          res = await getMaintenanceReport(params);
        }
        const data = res.data ?? res;
        setPreview(data);
        setPreviewRows(tableRowsFromPreview(data, type));
      } catch (err) {
        notifyError(err, 'Failed to load report preview');
        setPreview(null);
        setPreviewRows([]);
      } finally {
        setLoading(false);
      }
    },
    [startDate, endDate, clearAlert, notifyError],
  );

  useEffect(() => {
    loadPreview(activeType);
  }, [activeType, loadPreview]);

  const handleExport = async (format) => {
    if (exporting) return;
    setExporting(format);
    clearAlert();
    try {
      const response = await exportReport({
        type: activeType,
        format,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      const disposition = response.headers['content-disposition'] || '';
      const match = disposition.match(/filename="?([^"]+)"?/);
      const filename = match?.[1] || `tzw-${activeType}.${format}`;
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      notifySuccess(`${format.toUpperCase()} downloaded`);
    } catch (err) {
      notifyError(err, 'Export failed');
    } finally {
      setExporting('');
    }
  };

  const chartData = breakdownRows(preview);

  const previewColumns =
    previewRows.length > 0 ? Object.keys(previewRows[0]).slice(0, 6) : [];

  return (
    <DashboardLayout navItems={navItems}>
      <PageHeader
        badge="Reporting"
        title="Analytics & exports"
        subtitle="Aggregated data from extinguisher and inspection microservices."
      />

      <DashboardAlert variant={alert?.variant} message={alert?.message} onDismiss={clearAlert} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {REPORT_TYPES.map(({ id, label, icon: Icon, color }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveType(id)}
            className={`card text-left transition ring-2 ${activeType === id ? `ring-brand-500 ${color}` : 'ring-transparent hover:ring-slate-300 dark:hover:ring-slate-600'}`}
          >
            <Icon className="mb-2 h-6 w-6 text-brand-500" />
            <p className="font-display text-lg font-semibold">{label}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Live preview + export</p>
          </button>
        ))}
      </div>

      <div className="card mb-6 flex flex-wrap items-end gap-4">
        <label className="text-sm">
          <span className="auth-label">Start date</span>
          <input type="date" className="input-field mt-1" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </label>
        <label className="text-sm">
          <span className="auth-label">End date</span>
          <input type="date" className="input-field mt-1" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </label>
        <button type="button" className="btn-primary" onClick={() => loadPreview(activeType)} disabled={loading}>
          {loading ? 'Loading…' : 'Refresh preview'}
        </button>
        <button type="button" className="btn-secondary" disabled={!!exporting} onClick={() => handleExport('pdf')}>
          <Download className="h-4 w-4" />
          {exporting === 'pdf' ? 'Exporting…' : 'Export PDF'}
        </button>
        <button type="button" className="btn-secondary" disabled={!!exporting} onClick={() => handleExport('csv')}>
          <FileText className="h-4 w-4" />
          {exporting === 'csv' ? 'Exporting…' : 'Export CSV'}
        </button>
      </div>

      {preview?.total != null && (
        <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
          Total records in report: <strong>{preview.total}</strong>
          {preview.anchorDate && ` · anchor ${preview.anchorDate}`}
        </p>
      )}

      {chartData.length > 0 && (
        <ChartCard title="Summary chart" description={`${activeType} breakdown`} className="mb-6">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
              <XAxis dataKey="name" {...chartAxisProps} />
              <YAxis {...chartAxisProps} />
              <Tooltip contentStyle={chartTooltipStyle} />
              <Bar dataKey="value" fill={chartColors.primary} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      <div className="card overflow-x-auto">
        <h3 className="mb-4 font-display text-lg font-semibold">Preview</h3>
        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : previewRows.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No rows for this report. Adjust dates or add data in the services.
          </p>
        ) : (
          <table className="data-table-pro">
            <thead>
              <tr>
                {previewColumns.map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {previewRows.slice(0, 20).map((row, i) => (
                <tr key={row.id || i}>
                  {previewColumns.map((k) => (
                    <td key={k}>{String(row[k] ?? '—')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </DashboardLayout>
  );
}
