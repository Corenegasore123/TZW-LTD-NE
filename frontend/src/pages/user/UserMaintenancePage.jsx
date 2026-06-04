import { useEffect, useState } from 'react';
import { Calendar, Wrench } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardAlert from '../../components/ui/DashboardAlert';
import PageHeader from '../../components/ui/PageHeader';
import { useUserNav } from '../../hooks/useUserNav';
import { useAuth } from '../../contexts/AuthContext';
import { useFormNotify } from '../../hooks/useFormNotify';
import { listMaintenance, createAppointment } from '../../api/maintenanceApi';
import { listExtinguishers } from '../../api/extinguisherApi';
import { parseListResponse } from '../../utils/apiData';
import StatusBadge from '../../components/StatusBadge';
import { TableSkeleton } from '../../components/Skeleton';
import { formatDateTime } from '../../utils/userFormat';

const TYPE_LABELS = {
  inspection: 'Inspection',
  recharge: 'Recharge',
  replacement: 'Replacement',
};

export default function UserMaintenancePage() {
  const userNav = useUserNav();
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [extinguishers, setExtinguishers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    extinguisherId: '',
    type: 'inspection',
    scheduledDate: '',
    technicianNotes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const { alert, clearAlert, notifySuccess, notifyError } = useFormNotify();

  const load = () => {
    const params = user?.id ? { customerId: user.id } : {};
    Promise.all([listMaintenance(params), listExtinguishers({ limit: 100 })])
      .then(([maint, ext]) => {
        setRecords(parseListResponse(maint, ['records', 'maintenance', 'logs']).rows);
        setExtinguishers(parseListResponse(ext, ['extinguishers']).rows);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user?.id) load();
  }, [user?.id]);

  const handleRequest = async (e) => {
    e.preventDefault();
    clearAlert();
    if (!user?.id) {
      notifyError('User profile not linked. Sign out and sign in again.');
      return;
    }
    setSubmitting(true);
    try {
      await createAppointment({
        extinguisherId: form.extinguisherId,
        customerId: user.id,
        type: form.type,
        scheduledDate: form.scheduledDate,
        technicianNotes: form.technicianNotes,
      });
      notifySuccess('Maintenance request submitted successfully');
      setForm({ extinguisherId: '', type: 'inspection', scheduledDate: '', technicianNotes: '' });
      load();
    } catch (err) {
      notifyError(err, 'Failed to submit maintenance request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title="Maintenance" subtitle="Request and track service for your equipment" navItems={userNav}>
      <PageHeader
        badge="Service"
        title="Maintenance requests"
        subtitle="Schedule inspections, recharges, or replacements for your registered extinguishers."
      />

      <DashboardAlert variant={alert?.variant} message={alert?.message} onDismiss={clearAlert} />

      <div className="grid gap-6 lg:grid-cols-5">
        <form onSubmit={handleRequest} className="card lg:col-span-2">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 dark:bg-brand-950/50">
              <Wrench className="h-5 w-5 text-brand-600 dark:text-brand-400" />
            </span>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">New request</h3>
              <p className="text-xs text-slate-500">Our team will follow up on your preferred date</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Extinguisher</label>
              <select
                required
                className="input-field"
                value={form.extinguisherId}
                onChange={(e) => setForm({ ...form, extinguisherId: e.target.value })}
              >
                <option value="">Select equipment</option>
                {extinguishers.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.serialNumber}
                    {e.location ? ` — ${e.location}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Service type</label>
              <select
                className="input-field"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="inspection">Inspection</option>
                <option value="recharge">Recharge</option>
                <option value="replacement">Replacement</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Preferred date</label>
              <input
                type="date"
                required
                className="input-field"
                value={form.scheduledDate}
                onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Notes (optional)</label>
              <textarea
                rows={3}
                className="input-field"
                placeholder="Describe the issue or access instructions…"
                value={form.technicianNotes}
                onChange={(e) => setForm({ ...form, technicianNotes: e.target.value })}
              />
            </div>
            <button type="submit" disabled={submitting || extinguishers.length === 0} className="btn-primary w-full">
              {submitting ? 'Submitting…' : 'Submit request'}
            </button>
          </div>
        </form>

        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
          <div className="border-b border-slate-200 bg-slate-50/60 px-6 py-4 dark:border-slate-800 dark:bg-slate-800/30">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Request history</h3>
            <p className="mt-0.5 text-xs text-slate-500">Status updates from your safety provider</p>
          </div>

          {loading ? (
            <div className="p-6">
              <TableSkeleton />
            </div>
          ) : records.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <Calendar className="h-10 w-10 text-slate-300" />
              <p className="mt-4 font-medium text-slate-700 dark:text-slate-200">No maintenance records yet</p>
              <p className="mt-1 text-sm text-slate-500">Submit a request using the form on the left.</p>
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
                      {r.technicianNotes || r.description || 'No additional notes'}
                    </p>
                    <p className="mt-2 text-xs text-slate-400">
                      {r.scheduledDate && `Scheduled ${formatDateTime(r.scheduledDate)}`}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
