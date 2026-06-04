/**
 * Lets an admin link a fire extinguisher to an end-user account.
 * The chosen user will then see that unit under "My extinguishers".
 */
import { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { listUsers } from '../../api/userApi';
import { parseListResponse } from '../../utils/apiData';
import { USER } from '../../constants/roles';

export default function AssignCustomerModal({
  open,
  item,
  saving,
  onClose,
  onAssign,
}) {
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    if (!open) return;
    setSelectedId(item?.customerId || '');
    setLoadingUsers(true);
    listUsers({ role: USER, limit: 100, page: 1 })
      .then((envelope) => {
        const { rows } = parseListResponse(envelope, ['users', 'profiles']);
        setUsers(rows);
      })
      .catch(() => setUsers([]))
      .finally(() => setLoadingUsers(false));
  }, [open, item?.customerId]);

  if (!open || !item) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onAssign(selectedId || null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button type="button" className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} aria-label="Close" />
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-brand-50 p-2 text-brand-600 dark:bg-brand-950/40">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Assign to user</h2>
            <p className="mt-1 text-sm text-slate-500">
              Link extinguisher <span className="font-medium text-slate-700 dark:text-slate-300">{item.serialNumber}</span>
              {' '}to a customer account so they can view it in their portal.
            </p>
          </div>
        </div>

        <label className="mt-5 block text-sm font-medium text-slate-700 dark:text-slate-300">
          End user
          <select
            className="input-field mt-1.5 w-full"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            disabled={loadingUsers || saving}
          >
            <option value="">— Not assigned —</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName || u.email} ({u.email})
              </option>
            ))}
          </select>
        </label>

        {loadingUsers && (
          <p className="mt-2 text-xs text-slate-500">Loading user list…</p>
        )}

        <div className="mt-6 flex gap-2">
          <button type="button" className="btn-secondary flex-1" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn-primary flex-1" disabled={saving || loadingUsers}>
            {saving ? 'Saving…' : 'Save assignment'}
          </button>
        </div>
      </form>
    </div>
  );
}
