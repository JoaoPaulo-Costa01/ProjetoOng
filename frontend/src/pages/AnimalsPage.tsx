import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function AnimalsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-content">
          <span className="brand">Adote um Animal</span>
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
        <h1>Animais</h1>
        <p className="subtitle">
          Sessão iniciada como <strong>{user?.name}</strong> ({user?.email}).
        </p>
        <div className="card">
          <p>A listagem, o painel de contagem e o cadastro serão adicionados nas próximas etapas.</p>
        </div>
      </main>
    </div>
  );
}
