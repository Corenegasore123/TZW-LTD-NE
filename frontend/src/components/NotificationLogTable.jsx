import { Check, CheckCheck } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { TableSkeleton } from './Skeleton';
import { formatDateTime } from '../utils/userFormat';

function ChannelBadges({ channels, compact }) {
  const list = Array.isArray(channels) && channels.length ? channels : ['in_app', 'email'];
  if (compact && list.length > 1) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-800 dark:bg-brand-950/50 dark:text-brand-200">
        In-app + Email
      </span>
    );
  }
  return (
    <span className="inline-flex flex-wrap gap-1">
      {list.includes('in_app') && (
        <span className="rounded-md bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-800 dark:bg-sky-950/50 dark:text-sky-200">
          In-app
        </span>
      )}
      {list.includes('email') && (
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium dark:bg-slate-800">
          Email
        </span>
      )}
    </span>
  );
}

/**
 * @param {object} props
 * @param {object[]} props.items
 * @param {boolean} props.loading
 * @param {Set<string>} props.readIds
 * @param {(id: string) => void} props.onMarkRead
 * @param {() => void} props.onMarkAllRead
 * @param {boolean} [props.compact]
 */
export default function NotificationLogTable({
  items,
  loading,
  readIds,
  onMarkRead,
  onMarkAllRead,
  compact = false,
}) {
  const isItemRead = (n) => readIds.has(n.id) || Boolean(n.isRead);
  const unreadCount = items.filter((n) => !isItemRead(n)).length;

  if (loading) {
    return (
      <div className="p-6">
        <TableSkeleton rows={compact ? 4 : 6} />
      </div>
    );
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-3 dark:border-slate-700">
        <p className="text-xs text-slate-500">
          {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
        </p>
        {unreadCount > 0 && (
          <button type="button" className="btn-secondary py-1.5 text-xs" onClick={onMarkAllRead}>
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all as read
          </button>
        )}
      </div>
      <table className="data-table-pro">
        <thead>
          <tr>
            <th>Channels</th>
            <th>Subject</th>
            {!compact && <th>Status</th>}
            <th>Sent</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((n) => {
            const isRead = isItemRead(n);
            return (
              <tr key={n.id} className={isRead ? 'opacity-60' : ''}>
                <td>
                  <ChannelBadges channels={n.channels} compact={compact} />
                </td>
                <td>
                  <p className={`font-medium ${isRead ? 'text-slate-600 dark:text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                    {n.title || n.subject}
                  </p>
                  {n.message && n.message !== n.title && !compact && (
                    <p className="mt-0.5 max-w-md truncate text-xs text-slate-500">{n.message}</p>
                  )}
                </td>
                {!compact && (
                  <td>
                    <StatusBadge status={n.status} />
                  </td>
                )}
                <td className="whitespace-nowrap text-xs text-slate-500">
                  {formatDateTime(n.sentAt || n.createdAt)}
                </td>
                <td className="text-right">
                  {!isRead ? (
                    <button
                      type="button"
                      className="btn-secondary py-1 text-xs"
                      onClick={() => onMarkRead(n.id)}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Mark read
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">Read</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
