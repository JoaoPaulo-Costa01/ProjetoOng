import { FormEvent, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function LoginPage() {
  const { user, loading, sessionError, login, retrySession } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  if (loading) {
    return (
      <main className="page-center" aria-busy="true">
        <p className="loading-text">
          Acordando o sistema, pode levar alguns segundos...
        </p>
      </main>
    );
  }

  if (user) {
    return <Navigate to="/animals" replace />;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Informe o e-mail e a senha');
      return;
    }

    setSubmitting(true);
    try {
      await login(trimmedEmail, password);
      navigate('/animals', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-center">
      <section className="card login-card" aria-labelledby="login-title">
        <h1 id="login-title">Entrar no sistema</h1>
        <p className="subtitle">Cadastro e acompanhamento de animais para adoção</p>

        <form ref={formRef} onSubmit={handleSubmit} className="form" noValidate>
          {sessionError && (
            <div className="state-card" role="alert">
              <p className="error-message">{sessionError}</p>
              <button
                type="button"
                className="btn-secondary"
                onClick={retrySession}
              >
                Tentar de novo
              </button>
            </div>
          )}
          <div className="field">
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Senha</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          {error && (
            <div className="state-card" role="alert">
              <p className="error-message">{error}</p>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => formRef.current?.requestSubmit()}
              >
                Tentar de novo
              </button>
            </div>
          )}

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </section>
    </main>
  );
}
