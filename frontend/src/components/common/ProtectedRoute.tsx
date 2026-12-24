import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types/models';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

/**
 * Enforces authentication and Role-Based Access Control (RBAC) on client routes.
 * - Waits for GET /auth/me hydration when a JWT is present
 * - Unauthenticated guests redirect to /auth?redirect=<encoded-current-path>
 * - Unauthorized authenticated users redirect to their role's default dashboard
 */
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  children,
}) => {
  const { user, authLoading } = useAuth();
  const location = useLocation();
  const { t } = useTranslation();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBFBFD] text-sm font-bold text-[#64748B]">
        {t('common.loading')}
      </div>
    );
  }

  if (!user) {
    const target = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/auth?redirect=${target}`} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    const fallback = user.role === 'MEMBER' ? '/member' : '/admin';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
};
