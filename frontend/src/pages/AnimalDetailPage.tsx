import {
  FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { apiFetch } from '../utils/api';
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

type AnimalActionDialog = 'adopt' | 'reactivate' | null;

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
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
  const [dialog, setDialog] = useState<AnimalActionDialog>(null);
  const [adoptionDate, setAdoptionDate] = useState(getTodayDateString);
  const [actionNotes, setActionNotes] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionSubmitting, setActionSubmitting] = useState(false);
  const adoptButtonRef = useRef<HTMLButtonElement>(null);
  const reactivateButtonRef = useRef<HTMLButtonElement>(null);
  const adoptionDateRef = useRef<HTMLInputElement>(null);
  const returnNotesRef = useRef<HTMLTextAreaElement>(null);
  const dialogFormRef = useRef<HTMLFormElement>(null);
  const returnFocusRef = useRef<HTMLButtonElement | null>(null);

  const flashMessage = state?.flashMessage;

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    setError(null);

    try {
      const res = await apiFetch(`/api/animals/${id}`, {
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

  useEffect(() => {
    setActionMessage(null);
  }, [id]);

  useEffect(() => {
    if (dialog === 'adopt') adoptionDateRef.current?.focus();
    if (dialog === 'reactivate') returnNotesRef.current?.focus();
  }, [dialog]);

  function openDialog(
    nextDialog: Exclude<AnimalActionDialog, null>,
    trigger: HTMLButtonElement | null
  ) {
    returnFocusRef.current = trigger;
    setActionError(null);
    setActionMessage(null);
    setActionNotes('');
    setAdoptionDate(getTodayDateString());
    setDialog(nextDialog);
  }

  function closeDialog(restoreFocus = true) {
    const target = returnFocusRef.current;
    setDialog(null);
    setActionError(null);
    if (restoreFocus && target) {
      window.requestAnimationFrame(() => target.focus());
    }
  }

  async function handleAdopt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError(null);
    setActionSubmitting(true);
    try {
      const body: { adoptionDate: string; notes?: string } = { adoptionDate };
      if (actionNotes.trim()) body.notes = actionNotes.trim();
      const res = await apiFetch(`/api/animals/${id}/adopt`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error?.message ?? 'Não foi possível registrar a adoção.');
      }

      closeDialog(false);
      setActionMessage('Animal marcado como adotado');
      await loadDetail();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Erro de conexão ao registrar a adoção.'
      );
    } finally {
      setActionSubmitting(false);
    }
  }

  async function handleReactivate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError(null);
    setActionSubmitting(true);
    try {
      const body: { notes?: string } = {};
      if (actionNotes.trim()) body.notes = actionNotes.trim();
      const res = await apiFetch(`/api/animals/${id}/reactivate`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error?.message ?? 'Não foi possível registrar a devolução.');
      }

      closeDialog(false);
      setActionMessage('Animal reativado');
      await loadDetail();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Erro de conexão ao registrar a devolução.'
      );
    } finally {
      setActionSubmitting(false);
    }
  }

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
      {actionMessage && (
        <p className="success-message" role="status">
          {actionMessage}
          {animal.status === 'ADOPTED' && actionMessage === 'Animal marcado como adotado' && (
            <>
              {' '}
              <Link to="/animals">Voltar para disponíveis</Link>
            </>
          )}
        </p>
      )}
      {error && animal && (
        <div className="state-card" role="alert">
          <p className="error-message">{error}</p>
          <button type="button" className="btn-secondary" onClick={loadDetail}>
            Tentar de novo
          </button>
        </div>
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

      {animal.status === 'AVAILABLE' && (
        <section className="card detail-actions" aria-label="Ações do animal">
          <button
            ref={adoptButtonRef}
            type="button"
            className="btn-primary btn-inline"
            onClick={() => openDialog('adopt', adoptButtonRef.current)}
          >
            Marcar como adotado
          </button>
        </section>
      )}
      {animal.status === 'IN_TREATMENT' && (
        <section className="card detail-actions" aria-label="Ações do animal">
          <p>
            Para adotar, primeiro mude a situação para Disponível{' '}
            <Link to={`/animals/${animal.id}/edit`}>(Editar)</Link>
          </p>
        </section>
      )}
      {animal.status === 'ADOPTED' && (
        <section className="card detail-actions" aria-label="Ações do animal">
          <p>
            Adotado em{' '}
            {animal.adoptionDate ? formatDateBR(animal.adoptionDate) : 'data não informada'}
          </p>
          <button
            ref={reactivateButtonRef}
            type="button"
            className="btn-secondary"
            onClick={() => openDialog('reactivate', reactivateButtonRef.current)}
          >
            Reativar (devolução)
          </button>
        </section>
      )}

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

      {dialog && (
        <div className="dialog-backdrop">
          <div
            className="action-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="animal-action-title"
            tabIndex={-1}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                closeDialog();
              }
            }}
          >
            {dialog === 'adopt' ? (
              <form ref={dialogFormRef} className="form" onSubmit={handleAdopt}>
                <h2 id="animal-action-title">Marcar como adotado</h2>
                <div className="field">
                  <label htmlFor="adoptionDate">Data de adoção *</label>
                  <input
                    ref={adoptionDateRef}
                    id="adoptionDate"
                    type="date"
                    min={animal.entryDate}
                    max={getTodayDateString()}
                    value={adoptionDate}
                    onChange={(event) => setAdoptionDate(event.target.value)}
                    disabled={actionSubmitting}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="adoptionNotes">Observações (opcional)</label>
                  <p className="field-hint">
                    Não escreva nome, telefone ou documento de pessoas.
                  </p>
                  <textarea
                    id="adoptionNotes"
                    rows={3}
                    maxLength={300}
                    value={actionNotes}
                    onChange={(event) => setActionNotes(event.target.value)}
                    disabled={actionSubmitting}
                  />
                </div>
                {actionError && (
                  <div className="state-card" role="alert">
                    <p className="error-message">{actionError}</p>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => dialogFormRef.current?.requestSubmit()}
                      disabled={actionSubmitting}
                    >
                      Tentar de novo
                    </button>
                  </div>
                )}
                <div className="dialog-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => closeDialog()}
                    disabled={actionSubmitting}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="btn-primary btn-inline" disabled={actionSubmitting}>
                    {actionSubmitting ? 'Salvando...' : 'Confirmar adoção'}
                  </button>
                </div>
              </form>
            ) : (
              <form ref={dialogFormRef} className="form" onSubmit={handleReactivate}>
                <h2 id="animal-action-title">Reativar (devolução)</h2>
                <div className="field">
                  <label htmlFor="returnNotes">Motivo da devolução (opcional)</label>
                  <p className="field-hint">
                    Não escreva nome, telefone ou documento de pessoas.
                  </p>
                  <textarea
                    ref={returnNotesRef}
                    id="returnNotes"
                    rows={3}
                    maxLength={300}
                    value={actionNotes}
                    onChange={(event) => setActionNotes(event.target.value)}
                    disabled={actionSubmitting}
                  />
                </div>
                {actionError && (
                  <div className="state-card" role="alert">
                    <p className="error-message">{actionError}</p>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => dialogFormRef.current?.requestSubmit()}
                      disabled={actionSubmitting}
                    >
                      Tentar de novo
                    </button>
                  </div>
                )}
                <div className="dialog-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => closeDialog()}
                    disabled={actionSubmitting}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="btn-primary btn-inline" disabled={actionSubmitting}>
                    {actionSubmitting ? 'Salvando...' : 'Confirmar devolução'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}
