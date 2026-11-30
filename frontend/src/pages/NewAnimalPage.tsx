import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { apiFetch } from '../utils/api';

type Species = 'DOG' | 'CAT' | 'OTHER';
type Size = 'SMALL' | 'MEDIUM' | 'LARGE';
type Sex = 'MALE' | 'FEMALE';

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function NewAnimalPage() {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [species, setSpecies] = useState<Species | ''>('');
  const [size, setSize] = useState<Size | ''>('');
  const [sex, setSex] = useState<Sex | ''>('');
  const [breed, setBreed] = useState('');
  const [ageYears, setAgeYears] = useState('');
  const [ageMonths, setAgeMonths] = useState('');
  const [entryDate, setEntryDate] = useState(getTodayDateString);
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    return () => {
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhoto(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.photo;
      return next;
    });
  }

  function handleRemovePhoto() {
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhoto(null);
    setPhotoPreview(null);
  }

  function validateForm(): Record<string, string> {
    const errors: Record<string, string> = {};
    const trimmedName = name.trim();

    if (trimmedName.length < 2 || trimmedName.length > 60) {
      errors.name = 'Informe o nome (2 a 60 letras)';
    }
    if (!species) {
      errors.species = 'Selecione a espécie';
    }
    if (!size) {
      errors.size = 'Selecione o porte';
    }
    if (!sex) {
      errors.sex = 'Selecione o sexo';
    }
    if (ageYears.trim() === '' && ageMonths.trim() === '') {
      errors.ageYears = 'Informe a idade em anos e/ou meses';
    }
    if (!entryDate) {
      errors.entryDate = 'Informe a data de entrada';
    } else if (entryDate > getTodayDateString()) {
      errors.entryDate = 'A data de entrada não pode ser futura';
    }

    return errors;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError(null);

    const clientErrors = validateForm();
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
      if (breed.trim()) formData.append('breed', breed.trim());
      if (ageYears.trim() !== '') formData.append('ageYears', ageYears.trim());
      if (ageMonths.trim() !== '') formData.append('ageMonths', ageMonths.trim());
      formData.append('entryDate', entryDate);
      if (notes.trim()) formData.append('notes', notes.trim());
      if (photo) formData.append('photo', photo);

      const res = await apiFetch('/api/animals', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        if (data?.error?.details && Array.isArray(data.error.details)) {
          const apiFieldErrors: Record<string, string> = {};
          for (const item of data.error.details) {
            if (item.field && !apiFieldErrors[item.field]) {
              apiFieldErrors[item.field] = item.message;
            }
          }
          setFieldErrors(apiFieldErrors);
        }
        setSubmitError(
          data?.error?.message ?? 'Não foi possível cadastrar o animal.'
        );
        return;
      }

      navigate(`/animals/${data.animal.id}`, {
        replace: true,
        state: {
          animal: data.animal,
          flashMessage: 'Animal cadastrado',
        },
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Erro de conexão ao cadastrar. Seus dados foram mantidos.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Layout>
      <div className="page-header">
        <h1>Cadastrar animal</h1>
        <Link to="/animals" className="btn-secondary">
          Voltar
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
          {photoPreview && (
            <div className="photo-preview-wrap">
              <img
                src={photoPreview}
                alt="Pré-visualização da foto selecionada"
                className="photo-preview"
              />
              <button
                type="button"
                className="btn-secondary"
                onClick={handleRemovePhoto}
                disabled={submitting}
              >
                Remover foto
              </button>
            </div>
          )}
          {fieldErrors.photo && (
            <p className="field-error" role="alert">
              {fieldErrors.photo}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="name">Nome *</label>
          <input
            id="name"
            name="name"
            type="text"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={submitting}
            required
          />
          {fieldErrors.name && (
            <p className="field-error" role="alert">
              {fieldErrors.name}
            </p>
          )}
        </div>

        <fieldset className="field fieldset-group">
          <legend>Espécie *</legend>
          <div className="choice-group">
            {(
              [
                ['DOG', 'Cão'],
                ['CAT', 'Gato'],
                ['OTHER', 'Outro'],
              ] as const
            ).map(([value, label]) => (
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
            ))}
          </div>
          {fieldErrors.species && (
            <p className="field-error" role="alert">
              {fieldErrors.species}
            </p>
          )}
        </fieldset>

        <fieldset className="field fieldset-group">
          <legend>Porte *</legend>
          <div className="choice-group">
            {(
              [
                ['SMALL', 'Pequeno'],
                ['MEDIUM', 'Médio'],
                ['LARGE', 'Grande'],
              ] as const
            ).map(([value, label]) => (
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
            ))}
          </div>
          {fieldErrors.size && (
            <p className="field-error" role="alert">
              {fieldErrors.size}
            </p>
          )}
        </fieldset>

        <fieldset className="field fieldset-group">
          <legend>Sexo *</legend>
          <div className="choice-group">
            {(
              [
                ['MALE', 'Macho'],
                ['FEMALE', 'Fêmea'],
              ] as const
            ).map(([value, label]) => (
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
          {fieldErrors.sex && (
            <p className="field-error" role="alert">
              {fieldErrors.sex}
            </p>
          )}
        </fieldset>

        <div className="field">
          <label htmlFor="breed">Raça (opcional)</label>
          <input
            id="breed"
            name="breed"
            type="text"
            maxLength={60}
            value={breed}
            onChange={(e) => setBreed(e.target.value)}
            disabled={submitting}
          />
          {fieldErrors.breed && (
            <p className="field-error" role="alert">
              {fieldErrors.breed}
            </p>
          )}
        </div>

        <div className="age-row">
          <div className="field">
            <label htmlFor="ageYears">Idade (anos) *</label>
            <input
              id="ageYears"
              name="ageYears"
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
              name="ageMonths"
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
            name="entryDate"
            type="date"
            max={getTodayDateString()}
            value={entryDate}
            onChange={(e) => setEntryDate(e.target.value)}
            disabled={submitting}
            required
          />
          {fieldErrors.entryDate && (
            <p className="field-error" role="alert">
              {fieldErrors.entryDate}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="notes">Observações (opcional)</label>
          <p className="field-hint">
            Não escreva nome, telefone ou documento de pessoas.
          </p>
          <textarea
            id="notes"
            name="notes"
            rows={3}
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={submitting}
          />
          {fieldErrors.notes && (
            <p className="field-error" role="alert">
              {fieldErrors.notes}
            </p>
          )}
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
          {submitting ? 'Cadastrando...' : 'Cadastrar animal'}
        </button>
      </form>
    </Layout>
  );
}
