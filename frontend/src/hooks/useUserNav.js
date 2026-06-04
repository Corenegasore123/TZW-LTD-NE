/**
 * Sidebar links for the end-user portal (role USER).
 */
import { useMemo } from 'react';
import {
  LayoutDashboard,
  Flame,
  Bell,
  Wrench,
  User,
} from 'lucide-react';
import { useNotificationBadge, withNotificationBadge } from './useNotificationBadge';

const NOTIFICATIONS_PATH = '/user/notifications';

const userNavBase = [
  { to: '/user/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/user/extinguishers', label: 'Extinguishers', icon: Flame },
  { to: NOTIFICATIONS_PATH, label: 'Notifications', icon: Bell },
  { to: '/user/maintenance', label: 'Maintenance', icon: Wrench },
  { to: '/user/profile', label: 'Profile', icon: User },
];

export function useUserNav() {
  const { badge } = useNotificationBadge(NOTIFICATIONS_PATH);

  return useMemo(
    () => withNotificationBadge(userNavBase, badge, NOTIFICATIONS_PATH),
    [badge],
  );
}
