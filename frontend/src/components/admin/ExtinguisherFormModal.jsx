import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  EXTINGUISHER_TYPES,
  EXTINGUISHER_TYPE_LABELS,
  EXTINGUISHER_SIZES,
  EXTINGUISHER_STATUSES,
} from '../../constants/extinguisherTypes';
import { validateExtinguisherForm } from '../../utils/formValidation';

export const EMPTY_EXTINGUISHER_FORM = {
  serialNumber: '',
  location: '',
  type: 'water',
  size: '5lbs',
  installationDate: '',
  expiryDate: '',
  status: 'in_stock',
};

/** Modal for adding/editing extinguishers (admin / inspector). */
export default function ExtinguisherFormModal({
  open,
  item,
  saving,
  onClose,
  onSave,
}) {
  const [form, setForm] = useState(EMPTY_EXTINGUISHER_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const isEdit = Boolean(item);

  useEffect(() => {
    if (!open) return;
    if (item) {
      setForm({
        serialNumber: item.serialNumber || '',
        location: item.location || item.storageLocation || '',
        type: item.type || 'water',
        size: item.size || '5lbs',
        installationDate: item.installationDate?.slice(0, 10) || '',
        expiryDate: item.expiryDate?.slice(0, 10) || '',
        status: item.status || 'active',
      });
    } else {
      setForm(EMPTY_EXTINGUISHER_FORM);
    }
    setFieldErrors({});
  }, [open, item]);

  if (!open) return null;

  const set = (key) => (e) => {
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const { valid, fieldErrors: fe } = validateExtinguisherForm(form);
    if (!valid) {
      setFieldErrors(fe);
      return;
    }
    setFieldErrors({});
    onSave({
      serialNumber: form.serialNumber.trim(),
      location: form.location.trim(),
      type: form.type,
      size: form.size,
      installationDate: form.installationDate || null,
      expiryDate: form.expiryDate,
      status: form.status,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button type="button" className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} aria-label="Close" />
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {isEdit ? 'Edit extinguisher' : 'New extinguisher'}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Serial number, location, type, size, dates, and status only.
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {Object.keys(fieldErrors).length > 0 && (
            <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">
              Please correct the highlighted fields before saving.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium">Serial number *</label>
              <input required className="input-field" value={form.serialNumber} onChange={set('serialNumber')} />
              {fieldErrors.serialNumber && <p className="mt-1 text-xs text-red-600">{fieldErrors.serialNumber}</p>}
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium">Location *</label>
              <input required className="input-field" value={form.location} onChange={set('location')} />
              {fieldErrors.location && <p className="mt-1 text-xs text-red-600">{fieldErrors.location}</p>}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Type *</label>
              <select required className="input-field" value={form.type} onChange={set('type')}>
                {EXTINGUISHER_TYPES.map((t) => (
                  <option key={t} value={t}>{EXTINGUISHER_TYPE_LABELS[t]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Size *</label>
              <select required className="input-field" value={form.size} onChange={set('size')}>
                {EXTINGUISHER_SIZES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              {fieldErrors.size && <p className="mt-1 text-xs text-red-600">{fieldErrors.size}</p>}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Installation date</label>
              <input type="date" className="input-field" value={form.installationDate} onChange={set('installationDate')} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Expiry date *</label>
              <input required type="date" className="input-field" value={form.expiryDate} onChange={set('expiryDate')} />
              {fieldErrors.expiryDate && <p className="mt-1 text-xs text-red-600">{fieldErrors.expiryDate}</p>}
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium">Status *</label>
              <select required className="input-field" value={form.status} onChange={set('status')}>
                {EXTINGUISHER_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
              {fieldErrors.status && <p className="mt-1 text-xs text-red-600">{fieldErrors.status}</p>}
            </div>
          </div>

          <div className="mt-6 flex gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add extinguisher'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
