import { useEffect, useState } from 'react';

function Home() {
  const [healthStatus, setHealthStatus] = useState<string>('verificando...');

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => setHealthStatus(data.status))
      .catch(() => setHealthStatus('erro ao conectar'));
  }, []);

  return (
    <main style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto', fontFamily: 'system-ui, sans-serif' }}>
      <h1>🐾 Sistema de Adoção de Animais</h1>
      <p>Bem-vindo ao sistema de cadastro e acompanhamento de animais para adoção.</p>
      <section style={{ marginTop: '1.5rem', padding: '1rem', background: '#f5f5f5', borderRadius: '8px' }}>
        <h2>Status do Sistema</h2>
        <p>
          API: <strong style={{ color: healthStatus === 'ok' ? 'green' : 'red' }}>{healthStatus}</strong>
        </p>
      </section>
      <footer style={{ marginTop: '2rem', fontSize: '0.875rem', color: '#666' }}>
        <p>Projeto de Extensão — ONG de Proteção Animal</p>
      </footer>
    </main>
  );
}

export default Home;
