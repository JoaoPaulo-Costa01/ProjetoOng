import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import {
  Animal,
  AnimalMovement,
  formatAge,
  formatDateBR,
  MOVEMENT_LABEL,
  SEX_LABEL,
  SIZE_LABEL,
  SPECIES_LABEL,
  STATUS_LABEL,
} from '../utils/formatters';

interface AnimalDetailResponse {
  animal: Animal;
  movements: AnimalMovement[];
}

export function AnimalDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const state = location.state as {
    animal?: Animal;
    flashMessage?: string;
  } | null;

  const [animal, setAnimal] = useState<Animal | null>(state?.animal ?? null);
  const [movements, setMovements] = useState<AnimalMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const flashMessage = state?.flashMessage;

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    setError(null);

    try {
      const res = await fetch(`/api/animals/${id}`, {
        credentials: 'include',
      });

      if (res.status === 404) {
        setNotFound(true);
        setAnimal(null);
        return;
      }

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(
          data?.error?.message ?? 'Não foi possível carregar os detalhes do animal.'
        );
      }

      const data = (await res.json()) as AnimalDetailResponse;
      setAnimal(data.animal);
      setMovements(data.movements);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao carregar o detalhe.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  if (loading && !animal) {
    return (
      <Layout>
        <div className="card state-card" aria-busy="true">
          <p className="loading-text">Carregando animal...</p>
        </div>
      </Layout>
    );
  }

  if (notFound) {
    return (
      <Layout>
        <div className="page-header">
          <h1>Animal não encontrado</h1>
          <Link to="/animals" className="btn-secondary">
            Voltar para a lista
          </Link>
        </div>
        <div className="card">
          <p>O registro solicitado não existe ou não pôde ser localizado.</p>
        </div>
      </Layout>
    );
  }

  if (error && !animal) {
    return (
      <Layout>
        <div className="page-header">
          <h1>Detalhe do animal</h1>
          <Link to="/animals" className="btn-secondary">
            Voltar para a lista
          </Link>
        </div>
        <div className="card state-card" role="alert">
          <p className="error-message">{error}</p>
          <button type="button" className="btn-secondary" onClick={loadDetail}>
            Tentar de novo
          </button>
        </div>
      </Layout>
    );
  }

  if (!animal) {
    return null;
  }

  return (
    <Layout>
      {flashMessage && (
        <p className="success-message" role="status">
          {flashMessage}
        </p>
      )}

      <div className="page-header">
        <div className="detail-title-group">
          <h1>{animal.name}</h1>
          <span className={`status-badge status-${animal.status.toLowerCase()}`}>
            {STATUS_LABEL[animal.status] ?? animal.status}
          </span>
        </div>
        <Link to="/animals" className="btn-secondary">
          Voltar para a lista
        </Link>
        <Link to={`/animals/${animal.id}/edit`} className="btn-primary btn-inline">
          Editar
        </Link>
      </div>

      <div className="card detail-card">
        {animal.photoPath && (
          <img
            src={animal.photoPath}
            alt={`Foto de ${animal.name}`}
            className="detail-photo"
          />
        )}
        <dl className="detail-list">
          <div>
            <dt>Espécie</dt>
            <dd>{SPECIES_LABEL[animal.species] ?? animal.species}</dd>
          </div>
          <div>
            <dt>Raça</dt>
            <dd>{animal.breed || 'Não informada'}</dd>
          </div>
          <div>
            <dt>Porte</dt>
            <dd>{SIZE_LABEL[animal.size] ?? animal.size}</dd>
          </div>
          <div>
            <dt>Sexo</dt>
            <dd>{SEX_LABEL[animal.sex] ?? animal.sex}</dd>
          </div>
          <div>
            <dt>Idade aproximada</dt>
            <dd>{formatAge(animal.approxAgeMonths)}</dd>
          </div>
          <div>
            <dt>Data de entrada</dt>
            <dd>{formatDateBR(animal.entryDate)}</dd>
          </div>
          {animal.adoptionDate && (
            <div>
              <dt>Data de adoção</dt>
              <dd>{formatDateBR(animal.adoptionDate)}</dd>
            </div>
          )}
          {animal.notes && (
            <div>
              <dt>Observações</dt>
              <dd>{animal.notes}</dd>
            </div>
          )}
        </dl>
      </div>

      <section className="card history-section" aria-labelledby="history-title">
        <h2 id="history-title">Histórico</h2>
        {movements.length === 0 ? (
          <p className="subtitle">Nenhuma movimentação registrada.</p>
        ) : (
          <ol className="timeline">
            {movements.map((mov) => (
              <li key={mov.id} className="timeline-item">
                <div className="timeline-header">
                  <strong>{MOVEMENT_LABEL[mov.type] ?? mov.type}</strong>
                  <span className="timeline-date">{formatDateBR(mov.date)}</span>
                </div>
                {(mov.fromStatus || mov.toStatus) && (
                  <p className="timeline-meta">
                    {mov.fromStatus
                      ? `${STATUS_LABEL[mov.fromStatus] ?? mov.fromStatus} → `
                      : ''}
                    {mov.toStatus ? STATUS_LABEL[mov.toStatus] ?? mov.toStatus : ''}
                  </p>
                )}
                {mov.notes && <p className="timeline-notes">{mov.notes}</p>}
                <p className="timeline-user">Registrado por {mov.userName}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </Layout>
  );
}
