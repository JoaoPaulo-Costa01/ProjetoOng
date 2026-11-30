import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Layout } from '../components/Layout';

export function AnimalsPage() {
  const { user } = useAuth();

  return (
    <Layout>
      <div className="page-header">
        <h1>Animais</h1>
        <Link to="/animals/new" className="btn-primary btn-inline">
          Cadastrar animal
        </Link>
      </div>
      <p className="subtitle">
        Sessão iniciada como <strong>{user?.name}</strong> ({user?.email}).
      </p>
      <div className="card">
        <p>A listagem e o painel de contagem serão adicionados na próxima etapa.</p>
      </div>
    </Layout>
  );
}
