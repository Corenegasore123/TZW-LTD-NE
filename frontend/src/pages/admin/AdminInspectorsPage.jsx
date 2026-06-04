/**
 * Admin — create and manage field inspector accounts (role INSPECTOR).
 */
import { useCallback, useEffect, useState } from 'react';
import { Download, Plus, Search, Trash2, UserCog } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardAlert from '../../components/ui/DashboardAlert';
import PageHeader from '../../components/ui/PageHeader';
import TablePagination from '../../components/ui/TablePagination';
import { useAdminNav } from '../../hooks/useAdminNav';
import { useFormNotify } from '../../hooks/useFormNotify';
import { listUsers, deleteUser as deleteUserApi } from '../../api/userApi';
import { parseListResponse } from '../../utils/apiData';
import { createStaff } from '../../api/authApi';
import { TableSkeleton } from '../../components/Skeleton';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import { INSPECTOR_CSV_COLUMNS, inspectorsToCsvRows, downloadCsv } from '../../utils/csvExport';
import { INSPECTOR } from '../../constants/roles';
import { validateEmail, validatePassword } from '../../utils/formValidation';
import PasswordInput from '../../components/PasswordInput';

function getInitials(name) {
  if (!name) return '?';
  return name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export default function AdminInspectorsPage() {
  const navItems = useAdminNav();
  const [inspectors, setInspectors] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1, limit: 10 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phone: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const { alert, clearAlert, notifySuccess, notifyError } = useFormNotify();

  const load = useCallback(
    (targetPage) => {
      setLoading(true);
      listUsers({
        page: targetPage,
        limit: 10,
        search: search || undefined,
        role: INSPECTOR,
      })
        .then((envelope) => {
          const { rows, pagination: p } = parseListResponse(envelope, ['users']);
          setInspectors(rows);
          setPagination(p || { total: 0, page: targetPage, totalPages: 1, limit: 10 });
          setPage(p?.page || targetPage);
        })
        .catch((err) => notifyError(err, 'Failed to load inspectors'))
        .finally(() => setLoading(false));
    },
    [search, notifyError],
  );

  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => load(page), search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [page, search, load]);

  const validateCreate = () => {
    const errs = {};
    if (!form.firstName.trim()) errs.firstName = 'First name is required';
    if (!form.lastName.trim()) errs.lastName = 'Last name is required';
    const emailErr = validateEmail(form.email);
    if (emailErr) errs.email = emailErr;
    const passErr = validatePassword(form.password);
    if (passErr) errs.password = passErr;
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!validateCreate()) return;
    setCreating(true);
    clearAlert();
    try {
      await createStaff({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role: INSPECTOR,
        phone: form.phone?.trim() || undefined,
      });
      notifySuccess('Inspector account created — they can sign in with email + password + OTP');
      setCreateOpen(false);
      setForm({ firstName: '', lastName: '', email: '', password: '', phone: '' });
      load(1);
    } catch (err) {
      notifyError(err, 'Failed to create inspector');
    } finally {
      setCreating(false);
    }
  };

  const handleExportCsv = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      let all = [];
      let exportPage = 1;
      let totalPages = 1;
      do {
        const data = await listUsers({
          page: exportPage,
          limit: 100,
          role: INSPECTOR,
          search: search || undefined,
        });
        const { rows, pagination: p } = parseListResponse(data, ['users']);
        all = all.concat(rows);
        totalPages = p?.totalPages || 1;
        exportPage += 1;
      } while (exportPage <= totalPages);
      const headers = INSPECTOR_CSV_COLUMNS.map((c) => c.label);
      const rows = inspectorsToCsvRows(all).map((row) =>
        Object.fromEntries(INSPECTOR_CSV_COLUMNS.map((col) => [col.label, row[col.key]]))
      );
      downloadCsv(`tzw-inspectors-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
      notifySuccess(`Exported ${all.length} inspector${all.length === 1 ? '' : 's'}`);
    } catch (err) {
      notifyError(err, 'CSV export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteUserApi(deleteTarget.id);
      notifySuccess('Inspector removed');
      setDeleteTarget(null);
      load(page);
    } catch (err) {
      notifyError(err, 'Failed to remove inspector');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout navItems={navItems}>
      <PageHeader
        badge="Admin portal"
        title="Inspectors"
        subtitle="Create field inspector logins. Inspectors use the inspector dashboard at /inspector/dashboard after OTP sign-in."
      />

      <DashboardAlert variant={alert?.variant} message={alert?.message} onDismiss={clearAlert} />

      <div className="mb-6 flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder="Search name or email…"
            className="input-field pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button type="button" className="btn-secondary" disabled={exporting} onClick={handleExportCsv}>
          <Download className="h-4 w-4" />
          {exporting ? 'Exporting…' : 'Export CSV'}
        </button>
        <button type="button" className="btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Add inspector
        </button>
      </div>

      <div className="card overflow-x-auto">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : inspectors.length === 0 ? (
          <div className="py-12 text-center">
            <UserCog className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No inspectors yet. Add one to enable the inspector portal.</p>
          </div>
        ) : (
          <table className="data-table-pro">
            <thead>
              <tr>
                <th>Inspector</th>
                <th>Email</th>
                <th>Phone</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {inspectors.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                        {getInitials(u.fullName)}
                      </span>
                      <span className="font-semibold">{u.fullName}</span>
                    </div>
                  </td>
                  <td>{u.email}</td>
                  <td>{u.phone || '—'}</td>
                  <td className="text-right">
                    <button
                      type="button"
                      className="btn-secondary py-1.5 text-xs text-red-600"
                      onClick={() => setDeleteTarget(u)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <TablePagination
          page={page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit || 10}
          onPageChange={setPage}
        />
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleCreate} className="card w-full max-w-md space-y-4">
            <h3 className="font-display text-lg font-semibold">New inspector</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="auth-label">First name</span>
                <input
                  className="input-field mt-1"
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                />
                {formErrors.firstName && (
                  <span className="text-xs text-red-600">{formErrors.firstName}</span>
                )}
              </label>
              <label className="block text-sm">
                <span className="auth-label">Last name</span>
                <input
                  className="input-field mt-1"
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                />
                {formErrors.lastName && (
                  <span className="text-xs text-red-600">{formErrors.lastName}</span>
                )}
              </label>
            </div>
            <label className="block text-sm">
              <span className="auth-label">Email (lowercase)</span>
              <input
                type="email"
                className="input-field mt-1"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              {formErrors.email && <span className="text-xs text-red-600">{formErrors.email}</span>}
            </label>
            <PasswordInput
              id="inspector-temp-password"
              label="Temporary password"
              variant="dashboard"
              labelClassName="auth-label block text-sm font-medium text-slate-700 dark:text-slate-300"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              showIcon={false}
              autoComplete="new-password"
              placeholder="Min 8 chars, upper, lower, number, special"
              error={formErrors.password}
            />
            <label className="block text-sm">
              <span className="auth-label">Phone (optional)</span>
              <input
                className="input-field mt-1"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setCreateOpen(false)}>
                Cancel
              </button>
              <button type="submit" disabled={creating} className="btn-primary">
                {creating ? 'Creating…' : 'Create inspector'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        variant="danger"
        title="Remove inspector?"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.fullName}"? They will no longer be able to sign in.`
            : ''
        }
        confirmLabel="Remove"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
