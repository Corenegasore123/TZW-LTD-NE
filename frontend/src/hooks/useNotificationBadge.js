/**
 * Polls notification delivery log count for sidebar badge (staff + user).
 */
import { useEffect, useState } from 'react';
import { listNotifications } from '../api/notificationApi';
import { parseListResponse } from '../utils/apiData';

const POLL_MS = 60_000;

/**
 * @param {string} notificationsPath - nav item path to attach badge to
 */
export function useNotificationBadge(notificationsPath) {
  const [badge, setBadge] = useState(0);

  useEffect(() => {
    const load = () => {
      listNotifications({ limit: 1, page: 1 })
        .then((envelope) => {
          const { pagination, rows } = parseListResponse(envelope, ['notifications', 'logs']);
          const total = pagination?.total ?? rows.length;
          setBadge(typeof total === 'number' ? total : 0);
        })
        .catch(() => setBadge(0));
    };
    load();
    const id = setInterval(load, POLL_MS);
    return () => clearInterval(id);
  }, []);

  return { badge, notificationsPath };
}

/**
 * Merges badge into nav items for the notifications route.
 */
export function withNotificationBadge(navItems, badge, path) {
  if (!badge) return navItems;
  return navItems.map((item) =>
    item.to === path ? { ...item, badge } : item,
  );
}
