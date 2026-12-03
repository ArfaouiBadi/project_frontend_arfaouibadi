import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Client-side guard for convenience only: the API enforces the same rules on every request
export default function RequireAuth({ admin = false, children }: { admin?: boolean; children: ReactNode }) {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) return <p role="status" className="container state">Chargement…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (admin && user.role !== 'admin') {
    return (
      <p className="container state">
        Cette page est réservée aux administrateurs. <Link to="/">Retour au catalogue</Link>
      </p>
    );
  }
  return children;
}
