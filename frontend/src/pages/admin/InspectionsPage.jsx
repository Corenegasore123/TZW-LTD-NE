/**
 * @file InspectionsPage.jsx
 * Inspector: schedule, pending, complete. Admin: read-only list of all inspections.
 */
import { useCallback, useEffect, useState } from 'react';
import { ClipboardCheck, ListChecks, CalendarPlus, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardAlert from '../../components/ui/DashboardAlert';
import PageHeader from '../../components/ui/PageHeader';
import TablePagination from '../../components/ui/TablePagination';
import StatusBadge from '../../components/StatusBadge';
import { useDashboardNav } from '../../hooks/useDashboardNav';
import { useAuth } from '../../contexts/AuthContext';
import { useFormNotify } from '../../hooks/useFormNotify';
import { listExtinguishers } from '../../api/extinguisherApi';
import { parseListResponse } from '../../utils/apiData';
import {
  listInspections,
  listPendingInspections,
  createInspection,
  completeInspection,
} from '../../api/inspectionApi';
import { TableSkeleton } from '../../components/Skeleton';
import { formatDateTime } from '../../utils/userFormat';

const INSPECTOR_TABS = [
  { id: 'schedule', label: 'Schedule', icon: CalendarPlus },
  { id: 'all', label: 'All', icon: ListChecks },
  { id: 'pending', label: 'Pending', icon: ClipboardCheck },
  { id: 'complete', label: 'Complete', icon: CheckCircle2 },
];

function InspectionTable({ rows, showActions, onComplete }) {
  if (rows.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
        No inspections recorded yet.
      </p>
    );
  }
  return (
    <table className="data-table-pro">
      <thead>
        <tr>
          <th>Serial</th>
          <th>Location</th>
          <th>Scheduled</th>
          <th>Completed</th>
          <th>Status</th>
          <th>Result</th>
          {showActions && <th />}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            <td className="font-medium">{row.serialNumber || '—'}</td>
            <td>{row.location || '—'}</td>
            <td className="whitespace-nowrap text-sm">
              {row.scheduledDate
                ? `${row.scheduledDate}${row.scheduledTime ? ` ${row.scheduledTime}` : ''}`
                : '—'}
            </td>
            <td className="whitespace-nowrap text-sm text-slate-500">
              {row.completedAt ? formatDateTime(row.completedAt) : '—'}
            </td>
            <td>
              <StatusBadge status={row.status} />
            </td>
            <td>{row.result ? <StatusBadge status={row.result} /> : '—'}</td>
            {showActions && (
              <td className="text-right">
                {row.status !== 'completed' && (
                  <button type="button" className="btn-secondary py-1.5 text-xs" onClick={() => onComplete(row)}>
                    Complete
                  </button>
                )}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function InspectionsPage() {
  const navItems = useDashboardNav();
  const { isInspector, isAdmin } = useAuth();
  const adminView = isAdmin && !isInspector;

  const [tab, setTab] = useState(adminView ? 'all' : 'schedule');
  const [extinguishers, setExtinguishers] = useState([]);
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completeTarget, setCompleteTarget] = useState(null);
  const [completeForm, setCompleteForm] = useState({ result: 'pass', findings: '', recommendations: '' });
  const { alert, clearAlert, notifySuccess, notifyError } = useFormNotify();
  const [form, setForm] = useState({
    extinguisherId: '',
    scheduledDate: '',
    scheduledTime: '09:00',
    findings: '',
    recommendations: '',
  });

  useEffect(() => {
    if (!isInspector) return;
    listExtinguishers({ limit: 200, page: 1 })
      .then((envelope) => setExtinguishers(parseListResponse(envelope, ['extinguishers']).rows))
      .catch(() => setExtinguishers([]));
  }, [isInspector]);

  const loadList = useCallback(
    async (targetPage = 1) => {
      setLoading(true);
      clearAlert();
      try {
        let res;
        if (!adminView && tab === 'pending') {
          res = await listPendingInspections({ page: targetPage, limit: 10 });
        } else {
          res = await listInspections({
            page: targetPage,
            limit: adminView ? 20 : 10,
            status: !adminView && tab === 'complete' ? 'completed' : undefined,
          });
        }
        const { rows: list, pagination: p } = parseListResponse(res, ['inspections']);
        const filtered =
          !adminView && tab === 'complete' ? list.filter((i) => i.status === 'completed') : list;
        setRows(filtered);
        setPagination(p || { page: targetPage, totalPages: 1, total: filtered.length, limit: 10 });
        setPage(p?.page || targetPage);
      } catch (err) {
        notifyError(err, 'Failed to load inspections');
        setRows([]);
      } finally {
        setLoading(false);
      }
    },
    [tab, clearAlert, notifyError, adminView],
  );

  useEffect(() => {
    if (adminView || tab !== 'schedule') {
      loadList(page);
    }
  }, [tab, page, loadList, adminView]);

  useEffect(() => {
    if (!adminView && tab !== 'schedule') setPage(1);
  }, [tab, adminView]);

  const handleSchedule = async (e) => {
    e.preventDefault();
    clearAlert();
    setSubmitting(true);
    try {
      await createInspection({
        extinguisherId: form.extinguisherId,
        scheduledDate: form.scheduledDate,
        scheduledTime: form.scheduledTime,
        findings: form.findings || undefined,
        recommendations: form.recommendations || undefined,
      });
      notifySuccess('Inspection scheduled');
      setForm({ extinguisherId: '', scheduledDate: '', scheduledTime: '09:00', findings: '', recommendations: '' });
      setTab('all');
    } catch (err) {
      notifyError(err, 'Failed to schedule inspection');
    } finally {
      setSubmitting(false);
    }
  };

  const handleComplete = async (e) => {
    e.preventDefault();
    if (!completeTarget) return;
    setSubmitting(true);
    try {
      await completeInspection(completeTarget.id, {
        result: completeForm.result,
        findings: completeForm.findings || undefined,
        recommendations: completeForm.recommendations || undefined,
      });
      notifySuccess('Inspection marked complete');
      setCompleteTarget(null);
      loadList(page);
    } catch (err) {
      notifyError(err, 'Failed to complete inspection');
    } finally {
      setSubmitting(false);
    }
  };

  const portalLabel = isInspector ? 'Inspector portal' : 'Admin portal';

  return (
    <DashboardLayout navItems={navItems}>
      <PageHeader
        badge={portalLabel}
        title="Inspections"
        subtitle={
          adminView
            ? 'All field inspections recorded in the system (read-only).'
            : 'Schedule field visits, track pending work, and record completion results.'
        }
      />

      <DashboardAlert variant={alert?.variant} message={alert?.message} onDismiss={clearAlert} />

      {isInspector && (
        <div
          className="mb-6 flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-slate-100/80 p-1.5 dark:border-slate-700 dark:bg-slate-800/50"
          role="tablist"
        >
          {INSPECTOR_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                tab === id
                  ? 'bg-white text-brand-700 shadow-sm dark:bg-slate-900 dark:text-brand-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      )}

      {isInspector && tab === 'schedule' && (
        <form onSubmit={handleSchedule} className="card max-w-xl space-y-4">
          <label className="block text-sm">
            <span className="auth-label">Extinguisher</span>
            <select
              required
              className="input-field mt-1"
              value={form.extinguisherId}
              onChange={(e) => setForm({ ...form, extinguisherId: e.target.value })}
            >
              <option value="">Select equipment</option>
              {extinguishers.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.serialNumber}
                  {ex.location ? ` — ${ex.location}` : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="auth-label">Scheduled date</span>
            <input
              type="date"
              required
              className="input-field mt-1"
              value={form.scheduledDate}
              onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
            />
          </label>
          <label className="block text-sm">
            <span className="auth-label">Scheduled time</span>
            <input
              type="time"
              className="input-field mt-1"
              value={form.scheduledTime}
              onChange={(e) => setForm({ ...form, scheduledTime: e.target.value })}
            />
          </label>
          <button type="submit" disabled={submitting || extinguishers.length === 0} className="btn-primary">
            {submitting ? 'Scheduling…' : 'Schedule inspection'}
          </button>
        </form>
      )}

      {(adminView || tab !== 'schedule') && (
        <div className="card overflow-x-auto">
          {loading ? (
            <div className="p-6">
              <TableSkeleton rows={6} />
            </div>
          ) : (
            <InspectionTable
              rows={rows}
              showActions={isInspector && tab !== 'complete'}
              onComplete={(row) => {
                setCompleteTarget(row);
                setCompleteForm({ result: 'pass', findings: '', recommendations: '' });
              }}
            />
          )}
          <TablePagination
            page={page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit || 10}
            onPageChange={setPage}
          />
        </div>
      )}

      {completeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleComplete} className="card w-full max-w-md space-y-4">
            <h3 className="font-display text-lg font-semibold">Complete inspection</h3>
            <label className="block text-sm">
              <span className="auth-label">Result</span>
              <select
                className="input-field mt-1"
                value={completeForm.result}
                onChange={(e) => setCompleteForm({ ...completeForm, result: e.target.value })}
              >
                <option value="pass">Pass</option>
                <option value="fail">Fail</option>
                <option value="needs_maintenance">Needs maintenance</option>
              </select>
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setCompleteTarget(null)}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'Saving…' : 'Mark complete'}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
