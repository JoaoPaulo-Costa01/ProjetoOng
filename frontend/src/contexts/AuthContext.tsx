import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from 'react';
import { apiFetch, SLOW_CONNECTION_MESSAGE } from '../utils/api';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  sessionError: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  retrySession: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [sessionAttempt, setSessionAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      setSessionError(null);
      try {
        const res = await apiFetch('/api/auth/me', {
          credentials: 'include',
        });
        if (!active) return;

        if (res.ok) {
          const data = (await res.json()) as { user: AuthUser };
          setUser(data.user);
        } else if (res.status === 401) {
          setUser(null);
        } else {
          throw new Error('Não foi possível verificar a sessão. Tente novamente.');
        }
      } catch (error) {
        if (active) {
          setUser(null);
          setSessionError(
            error instanceof Error ? error.message : SLOW_CONNECTION_MESSAGE
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    checkSession();
    return () => {
      active = false;
    };
  }, [sessionAttempt]);

  const retrySession = useCallback(() => {
    setSessionError(null);
    setLoading(true);
    setSessionAttempt((attempt) => attempt + 1);
  }, []);

  async function login(email: string, password: string): Promise<void> {
    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      let message = 'Não foi possível entrar. Tente novamente.';
      try {
        const data = (await res.json()) as { error?: { message?: string } };
        if (data.error?.message) {
          message = data.error.message;
        }
      } catch {
        // fallback message
      }
      throw new Error(message);
    }

    const data = (await res.json()) as { user: AuthUser };
    setUser(data.user);
    setSessionError(null);
  }

  async function logout(): Promise<void> {
    const res = await apiFetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) {
      throw new Error('Não foi possível sair do sistema. Tente novamente.');
    }
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, sessionError, login, logout, retrySession }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return context;
}
