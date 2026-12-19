import { Navigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/hooks/useAuth.js';
import { Spinner } from '../ui/Spinner.jsx';

export function ProtectedRoute({ children, role, loginPath }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>;
  }
  if (!user) return <Navigate to={loginPath || "/admin/login"} replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}
