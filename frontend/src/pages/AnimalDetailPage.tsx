import { Link, useLocation, useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';

interface AnimalSummaryData {
  id: number;
  name: string;
  species: 'DOG' | 'CAT' | 'OTHER';
  breed: string | null;
  approxAgeMonths: number;
  size: 'SMALL' | 'MEDIUM' | 'LARGE';
  sex: 'MALE' | 'FEMALE';
  photoPath: string | null;
  entryDate: string;
  status: 'AVAILABLE' | 'IN_TREATMENT' | 'ADOPTED';
  notes: string | null;
}

const SPECIES_LABEL: Record<string, string> = {
  DOG: 'Cão',
  CAT: 'Gato',
  OTHER: 'Outro',
};

const SIZE_LABEL: Record<string, string> = {
  SMALL: 'Pequeno',
  MEDIUM: 'Médio',
  LARGE: 'Grande',
};

const SEX_LABEL: Record<string, string> = {
  MALE: 'Macho',
  FEMALE: 'Fêmea',
};

const STATUS_LABEL: Record<string, string> = {
  AVAILABLE: 'Disponível',
  IN_TREATMENT: 'Em tratamento',
  ADOPTED: 'Adotado',
};

function formatAge(totalMonths: number): string {
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? 'ano' : 'anos'}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? 'mês' : 'meses'}`);
  return parts.length > 0 ? parts.join(' e ') : 'Menos de 1 mês';
}

export function AnimalDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const state = location.state as {
    animal?: AnimalSummaryData;
    flashMessage?: string;
  } | null;

  const animal = state?.animal;
  const flashMessage = state?.flashMessage;

  return (
    <Layout>
      {flashMessage && (
        <p className="success-message" role="status">
          {flashMessage}
        </p>
      )}

      <div className="page-header">
        <h1>{animal ? animal.name : `Animal #${id}`}</h1>
        <Link to="/animals" className="btn-secondary">
          Voltar para a lista
        </Link>
      </div>

      {animal ? (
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
              <dt>Situação</dt>
              <dd>{STATUS_LABEL[animal.status] ?? animal.status}</dd>
            </div>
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
              <dd>{animal.entryDate}</dd>
            </div>
            {animal.notes && (
              <div>
                <dt>Observações</dt>
                <dd>{animal.notes}</dd>
              </div>
            )}
          </dl>
        </div>
      ) : (
        <div className="card">
          <p>A consulta completa de detalhe e histórico será adicionada no PRD 05.</p>
        </div>
      )}
    </Layout>
  );
}
