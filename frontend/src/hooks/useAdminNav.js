import { useMemo } from 'react';
import {
  LayoutDashboard,
  Users,
  UserCog,
  Flame,
  Bell,
  ClipboardCheck,
  FileText,
  ScrollText,
  Settings,
  UserCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNotificationBadge, withNotificationBadge } from './useNotificationBadge';

const NOTIFICATIONS_PATH = '/admin/notifications';

export const adminNav = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users, adminOnly: true },
  { to: '/admin/inspectors', label: 'Inspectors', icon: UserCog, adminOnly: true },
  { to: '/admin/extinguishers', label: 'Extinguishers', icon: Flame },
  { to: '/admin/inspections', label: 'Inspections', icon: ClipboardCheck },
  { to: NOTIFICATIONS_PATH, label: 'Notifications', icon: Bell },
  { to: '/admin/reports', label: 'Reports', icon: FileText },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText, adminOnly: true },
  { to: '/admin/profile', label: 'Profile', icon: UserCircle },
  { to: '/admin/settings', label: 'Settings', icon: Settings, adminOnly: true },
];

export function useAdminNav() {
  const { isAdmin } = useAuth();
  const { badge } = useNotificationBadge(NOTIFICATIONS_PATH);

  return useMemo(() => {
    const items = isAdmin ? adminNav : adminNav.filter((item) => !item.adminOnly);
    return withNotificationBadge(items, badge, NOTIFICATIONS_PATH);
  }, [isAdmin, badge]);
}
