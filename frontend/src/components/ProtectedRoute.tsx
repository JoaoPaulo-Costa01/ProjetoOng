import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function ProtectedRoute() {
  const { user, loading, sessionError, retrySession } = useAuth();

  if (loading) {
    return (
      <main className="page-center" aria-busy="true">
        <p className="loading-text">
          Acordando o sistema, pode levar alguns segundos...
        </p>
      </main>
    );
  }

  if (sessionError) {
    return (
      <main className="page-center">
        <section className="card state-card" role="alert">
          <p className="error-message">{sessionError}</p>
          <button type="button" className="btn-secondary" onClick={retrySession}>
            Tentar de novo
          </button>
        </section>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
