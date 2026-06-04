/**
 * Admin screen for managing end-user accounts (role USER) in user-service.
 */
import { useCallback, useEffect, useState } from 'react';
import { Download, Mail, Phone, Search, Trash2 } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardAlert from '../../components/ui/DashboardAlert';
import PageHeader from '../../components/ui/PageHeader';
import TablePagination from '../../components/ui/TablePagination';
import { useAdminNav } from '../../hooks/useAdminNav';
import { useFormNotify } from '../../hooks/useFormNotify';
import { listUsers, deleteUser as deleteUserApi } from '../../api/userApi';
import { parseListResponse } from '../../utils/apiData';
import { USER } from '../../constants/roles';
import { TableSkeleton } from '../../components/Skeleton';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import { USER_CSV_COLUMNS, usersToCsvRows, downloadCsv } from '../../utils/csvExport';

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

export default function AdminUsersPage() {
  const navItems = useAdminNav();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1, limit: 10 });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const { alert, clearAlert, notifySuccess, notifyError } = useFormNotify();

  const load = useCallback((targetPage) => {
    setLoading(true);
    listUsers({
      page: targetPage,
      limit: pageSize,
      search: search || undefined,
      role: USER,
    })
      .then((envelope) => {
        const { rows, pagination: p } = parseListResponse(envelope, ['users']);
        setUsers(rows);
        setPagination(p || { total: 0, page: targetPage, totalPages: 1, limit: pageSize });
        setPage(p?.page || targetPage);
      })
      .catch((err) => notifyError(err, 'Failed to load users'))
      .finally(() => setLoading(false));
  }, [pageSize, search, notifyError]);

  useEffect(() => {
    setPage(1);
  }, [search, pageSize]);

  useEffect(() => {
    const timer = setTimeout(() => load(page), search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [page, pageSize, search, load]);

  const handleExportCsv = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      let all = [];
      let exportPage = 1;
      let totalPages = 1;
      do {
        const data = await listUsers({ page: exportPage, limit: 100, role: USER, search: search || undefined });
        const { rows, pagination: p } = parseListResponse(data, ['users']);
        all = all.concat(rows);
        totalPages = p?.totalPages || 1;
        exportPage += 1;
      } while (exportPage <= totalPages);
      const headers = USER_CSV_COLUMNS.map((c) => c.label);
      const rows = usersToCsvRows(all).map((row) =>
        Object.fromEntries(USER_CSV_COLUMNS.map((col) => [col.label, row[col.key]]))
      );
      downloadCsv(`tzw-users-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
      notifySuccess(`Exported ${all.length} user${all.length === 1 ? '' : 's'}`);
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
      notifySuccess('User removed');
      setDeleteTarget(null);
      load(page);
    } catch (err) {
      notifyError(err, 'Failed to delete user');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout navItems={navItems}>
      <PageHeader
        badge="Admin portal"
        title="User directory"
        subtitle="Browse and manage registered end-user accounts."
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
      </div>

      <div className="card overflow-x-auto">
        {loading ? (
          <TableSkeleton rows={8} />
        ) : users.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">No users found.</p>
        ) : (
          <table className="data-table-pro">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                        {getInitials(u.fullName)}
                      </span>
                      <span className="font-semibold">{u.fullName}</span>
                    </div>
                  </td>
                  <td>
                    <span className="flex items-center gap-1.5 text-sm">
                      <Mail className="h-3.5 w-3.5" />
                      {u.email}
                    </span>
                  </td>
                  <td>
                    {u.phone ? (
                      <span className="flex items-center gap-1.5 text-sm">
                        <Phone className="h-3.5 w-3.5" />
                        {u.phone}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="capitalize">{u.role?.toLowerCase()}</td>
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
          limit={pageSize}
          onPageChange={setPage}
          onLimitChange={(l) => { setPageSize(l); setPage(1); }}
        />
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        variant="danger"
        title="Delete user?"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.fullName}"? Their account and profile will be removed from the database.`
            : ''
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
