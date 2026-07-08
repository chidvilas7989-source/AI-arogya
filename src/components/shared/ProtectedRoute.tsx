import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface Props {
  children: React.ReactNode;
  allowedRoles: Array<'staff' | 'district_admin' | 'super_admin'>;
}

export const ProtectedRoute: React.FC<Props> = ({ children, allowedRoles }) => {
  const { user, profile, loading } = useAuth();

  if (loading) return (
    <div className="loading-full">
      <div className="spinner" />
      <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontFamily: 'var(--font-display)' }}>
        Loading AI Arogya…
      </span>
    </div>
  );

  if (!user)    return <Navigate to="/login"     replace />;
  if (profile && !allowedRoles.includes(profile.role))
                return <Navigate to="/dashboard" replace />;

  return <>{children}</>;
};
