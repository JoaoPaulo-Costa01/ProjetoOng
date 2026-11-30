import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { apiFetch } from '../utils/api';
import {
  Animal,
  AnimalSpecies,
  AnimalStatus,
  formatAge,
  formatDateBR,
  SPECIES_LABEL,
  STATUS_LABEL,
} from '../utils/formatters';

interface AnimalsSummary {
  total: number;
  available: number;
  inTreatment: number;
  adopted: number;
  inShelter: number;
}

interface AnimalsListResponse {
  items: Animal[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

type StatusFilter = AnimalStatus | '';
type SpeciesFilter = AnimalSpecies | '';

export function AnimalsPage() {
  const [summary, setSummary] = useState<AnimalsSummary | null>(null);
  const [status, setStatus] = useState<StatusFilter>('AVAILABLE');
  const [species, setSpecies] = useState<SpeciesFilter>('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<Animal[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadSummary = useCallback(async () => {
    setSummaryError(null);
    try {
      const res = await apiFetch('/api/animals/summary', {
        credentials: 'include',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error?.message ?? 'Não foi possível carregar o painel.');
      }
      const data = (await res.json()) as AnimalsSummary;
      setSummary(data);
    } catch (err) {
      setSummaryError(
        err instanceof Error ? err.message : 'Erro ao carregar o painel.'
      );
    }
  }, []);

  const loadAnimals = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      if (species) params.set('species', species);
      if (debouncedQuery) params.set('q', debouncedQuery);
      params.set('page', String(page));

      const res = await apiFetch(`/api/animals?${params.toString()}`, {
        credentials: 'include',
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(
          data?.error?.message ?? 'Não foi possível carregar os animais.'
        );
      }

      const data = (await res.json()) as AnimalsListResponse;
      setItems(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao carregar a lista de animais.'
      );
    } finally {
      setLoading(false);
    }
  }, [status, species, debouncedQuery, page]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    loadAnimals();
  }, [loadAnimals]);

  function handleSelectStatus(nextStatus: StatusFilter) {
    setStatus(nextStatus);
    setPage(1);
  }

  function handleSelectSpecies(nextSpecies: SpeciesFilter) {
    setSpecies(nextSpecies);
    setPage(1);
  }

  function handleClearFilters() {
    setStatus('AVAILABLE');
    setSpecies('');
    setSearchInput('');
    setDebouncedQuery('');
    setPage(1);
  }

  function handleRetry() {
    loadSummary();
    loadAnimals();
  }

  return (
    <Layout>
      <div className="page-header">
        <h1>Animais</h1>
        <Link to="/animals/new" className="btn-primary btn-inline">
          Cadastrar animal
        </Link>
      </div>

      <section className="summary-grid" aria-label="Resumo do abrigo">
        <div className="summary-card">
          <span className="summary-label">No abrigo agora</span>
          <strong className="summary-value">
            {summary ? summary.inShelter : '—'}
          </strong>
        </div>

        <button
          type="button"
          className={`summary-card summary-btn ${status === 'AVAILABLE' ? 'active' : ''}`}
          onClick={() => handleSelectStatus('AVAILABLE')}
        >
          <span className="summary-label">Disponíveis</span>
          <strong className="summary-value">
            {summary ? summary.available : '—'}
          </strong>
        </button>

        <button
          type="button"
          className={`summary-card summary-btn ${status === 'IN_TREATMENT' ? 'active' : ''}`}
          onClick={() => handleSelectStatus('IN_TREATMENT')}
        >
          <span className="summary-label">Em tratamento</span>
          <strong className="summary-value">
            {summary ? summary.inTreatment : '—'}
          </strong>
        </button>

        <button
          type="button"
          className={`summary-card summary-btn ${status === 'ADOPTED' ? 'active' : ''}`}
          onClick={() => handleSelectStatus('ADOPTED')}
        >
          <span className="summary-label">Adotados</span>
          <strong className="summary-value">
            {summary ? summary.adopted : '—'}
          </strong>
        </button>
      </section>
      {summaryError && (
        <div className="state-card" role="alert">
          <p className="error-message">{summaryError}</p>
          <button type="button" className="btn-secondary" onClick={loadSummary}>
            Tentar de novo
          </button>
        </div>
      )}

      <section className="card filters-card" aria-label="Filtros">
        <div className="choice-group" role="group" aria-label="Filtrar por situação">
          {(
            [
              ['AVAILABLE', 'Disponíveis'],
              ['IN_TREATMENT', 'Em tratamento'],
              ['ADOPTED', 'Adotados'],
              ['', 'Todos'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={label}
              type="button"
              className={`choice-btn ${status === value ? 'active' : ''}`}
              aria-pressed={status === value}
              onClick={() => handleSelectStatus(value)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="filters-row">
          <div className="field">
            <label htmlFor="species-filter">Espécie</label>
            <select
              id="species-filter"
              value={species}
              onChange={(e) =>
                handleSelectSpecies(e.target.value as SpeciesFilter)
              }
            >
              <option value="">Todas</option>
              <option value="DOG">Cão</option>
              <option value="CAT">Gato</option>
              <option value="OTHER">Outro</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="search-filter">Buscar por nome ou raça</label>
            <input
              id="search-filter"
              type="search"
              maxLength={60}
              placeholder="Ex.: Thor ou Labrador"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
        </div>
      </section>

      {loading ? (
        <div className="card state-card" aria-busy="true">
          <p className="loading-text">Carregando animais...</p>
        </div>
      ) : error ? (
        <div className="card state-card" role="alert">
          <p className="error-message">{error}</p>
          <button type="button" className="btn-secondary" onClick={handleRetry}>
            Tentar de novo
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="card state-card">
          <p>Nenhum animal encontrado.</p>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleClearFilters}
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <>
          <p className="results-count">
            {total} {total === 1 ? 'animal encontrado' : 'animais encontrados'}
          </p>

          <ul className="animal-list">
            {items.map((animal) => (
              <li key={animal.id}>
                <Link to={`/animals/${animal.id}`} className="card animal-card">
                  <div className="animal-thumb">
                    {animal.photoPath ? (
                      <img
                        src={animal.photoPath}
                        alt={`Foto de ${animal.name}`}
                        loading="lazy"
                      />
                    ) : (
                      <span className="animal-thumb-placeholder" aria-hidden="true">
                        🐾
                      </span>
                    )}
                  </div>

                  <div className="animal-card-body">
                    <div className="animal-card-top">
                      <h2 className="animal-name">{animal.name}</h2>
                      <span className={`status-badge status-${animal.status.toLowerCase()}`}>
                        {STATUS_LABEL[animal.status] ?? animal.status}
                      </span>
                    </div>

                    <p className="animal-meta">
                      {SPECIES_LABEL[animal.species] ?? animal.species}
                      {animal.breed ? ` · ${animal.breed}` : ''}
                    </p>
                    <p className="animal-meta">
                      {formatAge(animal.approxAgeMonths)} · Entrada em{' '}
                      {formatDateBR(animal.entryDate)}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {totalPages > 1 && (
            <nav className="pagination" aria-label="Paginação">
              <button
                type="button"
                className="btn-secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Anterior
              </button>
              <span className="pagination-info">
                Página {page} de {totalPages}
              </span>
              <button
                type="button"
                className="btn-secondary"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Próxima
              </button>
            </nav>
          )}
        </>
      )}
    </Layout>
  );
}
