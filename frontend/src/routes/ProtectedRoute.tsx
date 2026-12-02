import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { dashboardPath, useAuth } from '../context/AuthContext';
import { LoadingSpinner } from '../components/ui/Feedback';
import type { Role } from '../types';

/** Blocks unauthenticated users and users whose role is not allowed. */
export default function ProtectedRoute({ roles }: { roles?: Role[] }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingSpinner className="min-h-[50vh]" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={dashboardPath(user.role)} replace />;
  return <Outlet />;
}
