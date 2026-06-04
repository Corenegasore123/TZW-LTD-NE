/**
 * @file ExtinguishersPage.jsx
 * Staff extinguisher inventory management (admin and inspector routes).
 */
import { useEffect, useState } from 'react';
import {
  Eye, Flame, Pencil, Plus, Search, Trash2,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardAlert from '../../components/ui/DashboardAlert';
import PageHeader from '../../components/ui/PageHeader';
import ConfirmDialog from '../../components/admin/ConfirmDialog';
import ExtinguisherFormModal from '../../components/admin/ExtinguisherFormModal';
import { useDashboardNav } from '../../hooks/useDashboardNav';
import { useAuth } from '../../contexts/AuthContext';
import { useFormNotify } from '../../hooks/useFormNotify';
import {
  listExtinguishers,
  createExtinguisher,
  updateExtinguisher,
  deleteExtinguisher,
} from '../../api/extinguisherApi';
import { parseListResponse } from '../../utils/apiData';
import StatusBadge from '../../components/StatusBadge';
import { TableSkeleton } from '../../components/Skeleton';
import { formatExpiryDate } from '../../utils/userFormat';
import { formatExtinguisherType } from '../../constants/extinguisherTypes';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'in_stock', label: 'In stock' },
  { value: 'active', label: 'Active' },
  { value: 'expiring_soon', label: 'Expiring soon' },
  { value: 'expired', label: 'Expired' },
];

function DetailRow({ label, value }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-900 dark:text-white">{value ?? '—'}</dd>
    </div>
  );
}

export default function ExtinguishersPage() {
  const navItems = useDashboardNav();
  const { isInspector, isAdmin } = useAuth();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [detailItem, setDetailItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const { alert, clearAlert, notifySuccess, notifyError } = useFormNotify();

  const loadInventory = () => {
    setLoading(true);
    const params = {
      search: search || undefined,
      status: statusFilter || undefined,
      limit: 100,
      page: 1,
    };
    if (!isAdmin && isInspector) {
      params.inventoryOnly = true;
    }
    listExtinguishers(params)
      .then((envelope) => {
        const { rows } = parseListResponse(envelope, ['extinguishers']);
        setItems(rows);
      })
      .catch((err) => {
        setItems([]);
        notifyError(err, 'Failed to load extinguishers');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadInventory();
  }, [search, statusFilter, isAdmin, isInspector]);

  const openCreate = () => {
    setEditItem(null);
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditItem(item);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditItem(null);
  };

  const handleSave = async (payload) => {
    if (submitting) return;
    clearAlert();
    setSubmitting(true);
    try {
      if (editItem) {
        await updateExtinguisher(editItem.id, payload);
        notifySuccess('Extinguisher updated');
      } else {
        await createExtinguisher(payload);
        notifySuccess('Extinguisher added');
      }
      closeForm();
      loadInventory();
    } catch (err) {
      notifyError(err, editItem ? 'Update failed' : 'Failed to add extinguisher');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || submitting) return;
    setSubmitting(true);
    try {
      await deleteExtinguisher(deleteTarget.id);
      notifySuccess('Extinguisher deleted');
      setDeleteTarget(null);
      if (detailItem?.id === deleteTarget.id) setDetailItem(null);
      loadInventory();
    } catch (err) {
      notifyError(err, 'Delete failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout navItems={navItems}>
      <PageHeader
        badge={isInspector ? 'Inspector portal' : 'Admin portal'}
        title="Extinguishers"
        subtitle="Serial number, location, type, size, installation and expiry dates, and status."
      />

      <DashboardAlert variant={alert?.variant} message={alert?.message} onDismiss={clearAlert} />

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-3">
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
              <select className="input-field w-auto min-w-[160px]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value || 'all'} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <button type="button" onClick={openCreate} className="btn-primary shrink-0">
              <Plus className="h-4 w-4" />
              Add extinguisher
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {loading ? (
              <div className="p-6"><TableSkeleton /></div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-20 text-center">
                <Flame className="h-10 w-10 text-slate-300" />
                <p className="mt-4 font-semibold">No inventory items</p>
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
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((e) => (
                      <tr key={e.id}>
                        <td className="font-semibold">{e.serialNumber || '—'}</td>
                        <td>{e.location || e.storageLocation || '—'}</td>
                        <td>{formatExtinguisherType(e.type)}</td>
                        <td>{e.size || e.capacity || '—'}</td>
                        <td className="whitespace-nowrap tabular-nums">{formatExpiryDate(e.installationDate)}</td>
                        <td className="whitespace-nowrap tabular-nums">{formatExpiryDate(e.expiryDate)}</td>
                        <td><StatusBadge status={e.status} /></td>
                        <td>
                          <div className="flex gap-1">
                            <button type="button" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800" title="View" onClick={() => setDetailItem(e)}>
                              <Eye className="h-4 w-4" />
                            </button>
                            <button type="button" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800" title="Edit" onClick={() => openEdit(e)}>
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button type="button" className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30" title="Delete" onClick={() => setDeleteTarget(e)}>
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

      <ExtinguisherFormModal
        open={formOpen}
        item={editItem}
        saving={submitting}
        onClose={closeForm}
        onSave={handleSave}
      />

      {detailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <button type="button" className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setDetailItem(null)} aria-label="Close" />
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <h2 className="text-lg font-semibold">Extinguisher details</h2>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <DetailRow label="Serial number" value={detailItem.serialNumber} />
              <DetailRow label="Location" value={detailItem.location || detailItem.storageLocation} />
              <DetailRow label="Type" value={formatExtinguisherType(detailItem.type)} />
              <DetailRow label="Size" value={detailItem.size || detailItem.capacity} />
              <DetailRow label="Installation date" value={formatExpiryDate(detailItem.installationDate)} />
              <DetailRow label="Expiry date" value={formatExpiryDate(detailItem.expiryDate)} />
              <DetailRow label="Status" value={<StatusBadge status={detailItem.status} />} />
            </dl>
            <div className="mt-6 flex gap-2">
              <button type="button" className="btn-secondary flex-1" onClick={() => setDetailItem(null)}>Close</button>
              <button type="button" className="btn-primary flex-1" onClick={() => { openEdit(detailItem); setDetailItem(null); }}>Edit</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        variant="danger"
        title="Delete extinguisher?"
        message={
          deleteTarget
            ? `Permanently remove extinguisher "${deleteTarget.serialNumber}"? This cannot be undone.`
            : 'This action cannot be undone.'
        }
        confirmLabel="Yes, delete"
        cancelLabel="Cancel"
        loading={submitting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}
