import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

const ProtectedRoute = ({ children, roles }) => {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <LoadingSpinner label="Verifying session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user?.role)) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 max-w-md dark:border-rose-900/50 dark:bg-rose-950/30">
          <h2 className="text-xl font-bold text-rose-700 dark:text-rose-400">Access Restricted</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Your current role (<span className="font-semibold">{user?.role}</span>) does not have permission to view this section.
          </p>
        </div>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
