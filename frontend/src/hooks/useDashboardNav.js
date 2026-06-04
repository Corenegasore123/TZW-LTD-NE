/**
 * Picks the correct sidebar for whoever is logged in (admin, inspector, or end user).
 */
import { useAuth } from '../contexts/AuthContext';
import { USER } from '../constants/roles';
import { useAdminNav } from './useAdminNav';
import { useInspectorNav } from './useInspectorNav';
import { useUserNav } from './useUserNav';

export function useDashboardNav() {
  const { user, isInspector } = useAuth();
  const adminNav = useAdminNav();
  const inspectorNav = useInspectorNav();
  const userNav = useUserNav();

  if (user?.role === USER) return userNav;
  if (isInspector) return inspectorNav;
  return adminNav;
}
