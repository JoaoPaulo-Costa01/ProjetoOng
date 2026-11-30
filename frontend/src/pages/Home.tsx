import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';

function Home() {
  const [healthStatus, setHealthStatus] = useState<string>('verificando...');
  const [healthError, setHealthError] = useState<string | null>(null);

  const checkHealth = useCallback(async () => {
    setHealthError(null);
    setHealthStatus('verificando...');
    try {
      const response = await apiFetch('/api/health');
      const data = (await response.json()) as { status: string };
      setHealthStatus(data.status);
    } catch (error) {
      setHealthStatus('erro ao conectar');
      setHealthError(
        error instanceof Error ? error.message : 'A conexão está lenta. Tente de novo.'
      );
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return (
    <main style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto', fontFamily: 'system-ui, sans-serif' }}>
      <h1>🐾 Sistema de Adoção de Animais</h1>
      <p>Bem-vindo ao sistema de cadastro e acompanhamento de animais para adoção.</p>
      <section style={{ marginTop: '1.5rem', padding: '1rem', background: '#f5f5f5', borderRadius: '8px' }}>
        <h2>Status do Sistema</h2>
        <p>
          API: <strong style={{ color: healthStatus === 'ok' ? 'green' : 'red' }}>{healthStatus}</strong>
        </p>
        {healthError && (
          <>
            <p role="alert">{healthError}</p>
            <button type="button" onClick={checkHealth}>Tentar de novo</button>
          </>
        )}
      </section>
      <footer style={{ marginTop: '2rem', fontSize: '0.875rem', color: '#666' }}>
        <p>Projeto de Extensão — ONG de Proteção Animal</p>
      </footer>
    </main>
  );
}

export default Home;
