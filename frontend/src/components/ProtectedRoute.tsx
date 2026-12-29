import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--pc-bg)]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-7 h-7 border-2 border-[var(--pc-amber)] border-t-transparent rounded-full animate-spin" />
          <p className="text-[var(--pc-text-secondary)] font-mono-code text-xs">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
