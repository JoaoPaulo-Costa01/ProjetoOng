import { ReactNode, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError(null);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : 'Não foi possível sair do sistema.'
      );
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-content">
          <Link to="/animals" className="brand">
            Adote um Animal
          </Link>
          <div className="topbar-user">
            <span className="user-name">{user?.name}</span>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? 'Saindo...' : 'Sair'}
            </button>
          </div>
        </div>
      </header>
      <main className="container">
        {logoutError && (
          <div className="state-card" role="alert">
            <p className="error-message">{logoutError}</p>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleLogout}
            >
              Tentar de novo
            </button>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
