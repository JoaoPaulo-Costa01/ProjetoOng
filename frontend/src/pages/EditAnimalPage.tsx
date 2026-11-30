import {
  ChangeEvent,
  FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { apiFetch } from '../utils/api';
import {
  Animal,
  AnimalSex,
  AnimalSize,
  AnimalSpecies,
  AnimalStatus,
} from '../utils/formatters';

interface AnimalDetailResponse {
  animal: Animal;
}

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function EditAnimalPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [name, setName] = useState('');
  const [species, setSpecies] = useState<AnimalSpecies | ''>('');
  const [size, setSize] = useState<AnimalSize | ''>('');
  const [sex, setSex] = useState<AnimalSex | ''>('');
  const [breed, setBreed] = useState('');
  const [ageYears, setAgeYears] = useState('');
  const [ageMonths, setAgeMonths] = useState('');
  const [entryDate, setEntryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<AnimalStatus>('AVAILABLE');
  const [statusNote, setStatusNote] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const loadAnimal = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    setSubmitError(null);
    try {
      const res = await apiFetch(`/api/animals/${id}`, {
        credentials: 'include',
      });
      if (res.status === 404) {
        setNotFound(true);
        setAnimal(null);
        return;
      }
      const data = (await res.json().catch(() => null)) as
        | AnimalDetailResponse
        | { error?: { message?: string } }
        | null;
      if (!res.ok) {
        throw new Error(
          data && 'error' in data
            ? data.error?.message ?? 'Não foi possível carregar o animal.'
            : 'Não foi possível carregar o animal.'
        );
      }
      if (!data || !('animal' in data)) {
        throw new Error('Resposta inválida ao carregar o animal.');
      }

      const loaded = data.animal;
      setAnimal(loaded);
      setName(loaded.name);
      setSpecies(loaded.species);
      setSize(loaded.size);
      setSex(loaded.sex);
      setBreed(loaded.breed ?? '');
      setAgeYears(String(Math.floor(loaded.approxAgeMonths / 12)));
      setAgeMonths(String(loaded.approxAgeMonths % 12));
      setEntryDate(loaded.entryDate);
      setNotes(loaded.notes ?? '');
      setStatus(loaded.status);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Erro ao carregar os dados do animal.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAnimal();
  }, [loadAnimal]);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
    setFieldErrors((previous) => {
      const next = { ...previous };
      delete next.photo;
      return next;
    });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError(null);

    const clientErrors: Record<string, string> = {};
    if (name.trim().length < 2 || name.trim().length > 60) {
      clientErrors.name = 'Informe o nome (2 a 60 letras)';
    }
    if (!species) clientErrors.species = 'Selecione a espécie';
    if (!size) clientErrors.size = 'Selecione o porte';
    if (!sex) clientErrors.sex = 'Selecione o sexo';
    if (!ageYears.trim() && !ageMonths.trim()) {
      clientErrors.ageYears = 'Informe a idade em anos e/ou meses';
    }
    if (!entryDate) {
      clientErrors.entryDate = 'Informe a data de entrada';
    } else if (entryDate > getTodayDateString()) {
      clientErrors.entryDate = 'A data de entrada não pode ser futura';
    } else if (animal?.adoptionDate && entryDate > animal.adoptionDate) {
      clientErrors.entryDate =
        'A data de entrada não pode ser posterior à data de adoção';
    }
    if (status !== animal?.status && statusNote.length > 300) {
      clientErrors.statusNote = 'O motivo deve ter no máximo 300 caracteres';
    }
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('species', species);
      formData.append('size', size);
      formData.append('sex', sex);
      formData.append('breed', breed.trim());
      formData.append('ageYears', ageYears.trim());
      formData.append('ageMonths', ageMonths.trim());
      formData.append('entryDate', entryDate);
      formData.append('notes', notes.trim());
      if (animal?.status !== 'ADOPTED') {
        formData.append('status', status);
      }
      if (status !== animal?.status && statusNote.trim()) {
        formData.append('statusNote', statusNote.trim());
      }
      if (photo) formData.append('photo', photo);

      const res = await apiFetch(`/api/animals/${id}`, {
        method: 'PATCH',
        credentials: 'include',
        body: formData,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (Array.isArray(data?.error?.details)) {
          const apiErrors: Record<string, string> = {};
          for (const item of data.error.details) {
            if (item.field && !apiErrors[item.field]) {
              apiErrors[item.field] = item.message;
            }
          }
          setFieldErrors(apiErrors);
        }
        setSubmitError(data?.error?.message ?? 'Não foi possível salvar as alterações.');
        return;
      }

      navigate(`/animals/${data.animal.id}`, {
        replace: true,
        state: {
          animal: data.animal,
          flashMessage: 'Alterações salvas',
        },
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Erro de conexão ao salvar. Seus dados foram mantidos.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="card state-card" aria-busy="true">
          <p className="loading-text">Carregando dados do animal...</p>
        </div>
      </Layout>
    );
  }

  if (notFound) {
    return (
      <Layout>
        <div className="page-header">
          <h1>Animal não encontrado</h1>
          <Link to="/animals" className="btn-secondary">Voltar para a lista</Link>
        </div>
      </Layout>
    );
  }

  if (!animal) {
    return (
      <Layout>
        <div className="page-header">
          <h1>Editar animal</h1>
          <Link to="/animals" className="btn-secondary">Voltar para a lista</Link>
        </div>
        <div className="card state-card" role="alert">
          <p className="error-message">{submitError}</p>
          <button type="button" className="btn-secondary" onClick={loadAnimal}>
            Tentar de novo
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="page-header">
        <h1>Editar {animal.name}</h1>
        <Link to={`/animals/${animal.id}`} className="btn-secondary">
          Cancelar
        </Link>
      </div>

      <form ref={formRef} onSubmit={handleSubmit} className="card form" noValidate>
        <div className="field">
          <label htmlFor="photo">Foto do animal (opcional, até 2 MB)</label>
          <input
            id="photo"
            name="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            onChange={handlePhotoChange}
            disabled={submitting}
          />
          {(photoPreview || animal.photoPath) && (
            <div className="photo-preview-wrap">
              <img
                src={photoPreview ?? animal.photoPath ?? ''}
                alt={`Pré-visualização da foto de ${animal.name}`}
                className="photo-preview"
              />
            </div>
          )}
          {fieldErrors.photo && <p className="field-error" role="alert">{fieldErrors.photo}</p>}
        </div>

        <div className="field">
          <label htmlFor="name">Nome *</label>
          <input
            id="name"
            type="text"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={submitting}
            required
          />
          {fieldErrors.name && <p className="field-error" role="alert">{fieldErrors.name}</p>}
        </div>

        <fieldset className="field fieldset-group">
          <legend>Espécie *</legend>
          <div className="choice-group">
            {([['DOG', 'Cão'], ['CAT', 'Gato'], ['OTHER', 'Outro']] as const).map(
              ([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`choice-btn ${species === value ? 'active' : ''}`}
                  aria-pressed={species === value}
                  onClick={() => setSpecies(value)}
                  disabled={submitting}
                >
                  {label}
                </button>
              )
            )}
          </div>
          {fieldErrors.species && <p className="field-error" role="alert">{fieldErrors.species}</p>}
        </fieldset>

        <fieldset className="field fieldset-group">
          <legend>Porte *</legend>
          <div className="choice-group">
            {([['SMALL', 'Pequeno'], ['MEDIUM', 'Médio'], ['LARGE', 'Grande']] as const).map(
              ([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`choice-btn ${size === value ? 'active' : ''}`}
                  aria-pressed={size === value}
                  onClick={() => setSize(value)}
                  disabled={submitting}
                >
                  {label}
                </button>
              )
            )}
          </div>
          {fieldErrors.size && <p className="field-error" role="alert">{fieldErrors.size}</p>}
        </fieldset>

        <fieldset className="field fieldset-group">
          <legend>Sexo *</legend>
          <div className="choice-group">
            {([['MALE', 'Macho'], ['FEMALE', 'Fêmea']] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`choice-btn ${sex === value ? 'active' : ''}`}
                aria-pressed={sex === value}
                onClick={() => setSex(value)}
                disabled={submitting}
              >
                {label}
              </button>
            ))}
          </div>
          {fieldErrors.sex && <p className="field-error" role="alert">{fieldErrors.sex}</p>}
        </fieldset>

        <div className="field">
          <label htmlFor="breed">Raça (opcional)</label>
          <input
            id="breed"
            type="text"
            maxLength={60}
            value={breed}
            onChange={(e) => setBreed(e.target.value)}
            disabled={submitting}
          />
          {fieldErrors.breed && <p className="field-error" role="alert">{fieldErrors.breed}</p>}
        </div>

        <div className="age-row">
          <div className="field">
            <label htmlFor="ageYears">Idade (anos) *</label>
            <input
              id="ageYears"
              type="number"
              min={0}
              max={30}
              inputMode="numeric"
              value={ageYears}
              onChange={(e) => setAgeYears(e.target.value)}
              disabled={submitting}
            />
          </div>
          <div className="field">
            <label htmlFor="ageMonths">Meses</label>
            <input
              id="ageMonths"
              type="number"
              min={0}
              max={11}
              inputMode="numeric"
              value={ageMonths}
              onChange={(e) => setAgeMonths(e.target.value)}
              disabled={submitting}
            />
          </div>
        </div>
        {(fieldErrors.ageYears || fieldErrors.ageMonths) && (
          <p className="field-error" role="alert">
            {fieldErrors.ageYears || fieldErrors.ageMonths}
          </p>
        )}

        <div className="field">
          <label htmlFor="entryDate">Data de entrada *</label>
          <input
            id="entryDate"
            type="date"
            max={getTodayDateString()}
            value={entryDate}
            onChange={(e) => setEntryDate(e.target.value)}
            disabled={submitting}
            required
          />
          {fieldErrors.entryDate && <p className="field-error" role="alert">{fieldErrors.entryDate}</p>}
        </div>

        <div className="field">
          <label htmlFor="status">Situação *</label>
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as AnimalStatus)}
            disabled={submitting || animal.status === 'ADOPTED'}
          >
            <option value="AVAILABLE">Disponível</option>
            <option value="IN_TREATMENT">Em tratamento</option>
            {animal.status === 'ADOPTED' && <option value="ADOPTED">Adotado</option>}
          </select>
          {animal.status === 'ADOPTED' && (
            <p className="field-hint">Este animal foi adotado. Use a ação Reativar para mudar a situação.</p>
          )}
        </div>

        {status !== animal.status && (
          <div className="field">
            <label htmlFor="statusNote">Motivo da mudança (opcional)</label>
            <textarea
              id="statusNote"
              rows={3}
              maxLength={300}
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              disabled={submitting}
            />
            {fieldErrors.statusNote && <p className="field-error" role="alert">{fieldErrors.statusNote}</p>}
          </div>
        )}

        <div className="field">
          <label htmlFor="notes">Observações (opcional)</label>
          <p className="field-hint">Não escreva nome, telefone ou documento de pessoas.</p>
          <textarea
            id="notes"
            rows={3}
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={submitting}
          />
          {fieldErrors.notes && <p className="field-error" role="alert">{fieldErrors.notes}</p>}
        </div>

        {submitError && (
          <div className="state-card" role="alert">
            <p className="error-message">{submitError}</p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => formRef.current?.requestSubmit()}
              disabled={submitting}
            >
              Tentar de novo
            </button>
          </div>
        )}
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Salvando...' : 'Salvar alterações'}
        </button>
      </form>
    </Layout>
  );
}
