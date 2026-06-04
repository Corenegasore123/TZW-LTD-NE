/**
 * Navigation for field inspectors — no admin-only items.
 */
import { useMemo } from 'react';
import {
  LayoutDashboard,
  Flame,
  ClipboardCheck,
  Wrench,
  FileText,
  UserCircle,
  Bell,
} from 'lucide-react';
import { useNotificationBadge, withNotificationBadge } from './useNotificationBadge';

const NOTIFICATIONS_PATH = '/inspector/notifications';

const inspectorNavBase = [
  { to: '/inspector/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/inspector/extinguishers', label: 'Extinguishers', icon: Flame },
  { to: '/inspector/inspections', label: 'Inspections', icon: ClipboardCheck },
  { to: NOTIFICATIONS_PATH, label: 'Notifications', icon: Bell },
  { to: '/inspector/maintenance', label: 'Maintenance', icon: Wrench },
  { to: '/inspector/reports', label: 'Reports', icon: FileText },
  { to: '/inspector/profile', label: 'Profile', icon: UserCircle },
];

export function useInspectorNav() {
  const { badge } = useNotificationBadge(NOTIFICATIONS_PATH);

  return useMemo(
    () => withNotificationBadge(inspectorNavBase, badge, NOTIFICATIONS_PATH),
    [badge],
  );
}
