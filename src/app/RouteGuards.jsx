import { Link, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { AnimatedRedirect } from '@/contexts/RouteTransitionContext';
import { LoadingState } from '@/components/ui/LoadingSpinner';

export function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingState label="Checking session..." />;
  if (!isAuthenticated) {
    return (
      <AnimatedRedirect
        to="/login"
        state={{ from: location.pathname + location.search }}
        replace
      />
    );
  }
  return children;
}

export function AdminRoute({ children, permission = 'admin.access' }) {
  const { isAuthenticated, isStaff, isAdmin, hasPermission, roleName, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingState label="Verifying access..." />;
  if (!isAuthenticated) {
    return (
      <AnimatedRedirect
        to="/login"
        state={{ from: location.pathname + location.search }}
        replace
      />
    );
  }
  if (!isStaff && !isAdmin) {
    return <AnimatedRedirect to="/" replace />;
  }
  if (permission && !hasPermission(permission)) {
    return (
      <div className="mx-auto max-w-lg rounded-control border border-line bg-surface p-8 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-warn" aria-hidden="true" />
        <h1 className="mt-3 text-[20px] font-semibold text-ink">Access restricted</h1>
        <p className="mt-2 text-[14px] text-ink-muted">
          Your current role (<strong>{roleName}</strong>) does not have permission to open this section.
        </p>
        <Link
          to="/admin"
          className="btn-press mt-5 inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-hover"
        >
          Back to overview
        </Link>
      </div>
    );
  }
  return children;
}
