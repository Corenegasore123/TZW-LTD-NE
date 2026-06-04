/**
 * @file ProtectedRoute.jsx
 * Route guard: requires authenticated user and optional role allow-list.
 */
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import LoadingScreen from './LoadingScreen';
import { ROLE_DASHBOARDS } from '../constants/roles';

export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={ROLE_DASHBOARDS[user.role] || '/login'} replace />;
  }

  return <Outlet />;
}
