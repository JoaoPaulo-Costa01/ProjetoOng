export type AnimalStatus = 'AVAILABLE' | 'IN_TREATMENT' | 'ADOPTED';
export type AnimalSpecies = 'DOG' | 'CAT' | 'OTHER';
export type AnimalSize = 'SMALL' | 'MEDIUM' | 'LARGE';
export type AnimalSex = 'MALE' | 'FEMALE';

export interface Animal {
  id: number;
  name: string;
  species: AnimalSpecies;
  breed: string | null;
  approxAgeMonths: number;
  size: AnimalSize;
  sex: AnimalSex;
  photoPath: string | null;
  entryDate: string;
  status: AnimalStatus;
  adoptionDate: string | null;
  notes: string | null;
}

export interface AnimalMovement {
  id: number;
  type: 'ENTRY' | 'STATUS_CHANGE' | 'ADOPTION' | 'RETURN';
  fromStatus: AnimalStatus | null;
  toStatus: AnimalStatus | null;
  date: string;
  notes: string | null;
  userName: string;
}

export const SPECIES_LABEL: Record<string, string> = {
  DOG: 'Cão',
  CAT: 'Gato',
  OTHER: 'Outro',
};

export const SIZE_LABEL: Record<string, string> = {
  SMALL: 'Pequeno',
  MEDIUM: 'Médio',
  LARGE: 'Grande',
};

export const SEX_LABEL: Record<string, string> = {
  MALE: 'Macho',
  FEMALE: 'Fêmea',
};

export const STATUS_LABEL: Record<string, string> = {
  AVAILABLE: 'Disponível',
  IN_TREATMENT: 'Em tratamento',
  ADOPTED: 'Adotado',
};

export const MOVEMENT_LABEL: Record<string, string> = {
  ENTRY: 'Entrada',
  STATUS_CHANGE: 'Mudança de status',
  ADOPTION: 'Adoção',
  RETURN: 'Devolução',
};

export function formatAge(totalMonths: number): string {
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? 'ano' : 'anos'}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? 'mês' : 'meses'}`);
  return parts.length > 0 ? parts.join(' e ') : 'Menos de 1 mês';
}

export function formatDateBR(yyyyMmDd: string): string {
  const parts = yyyyMmDd.split('-');
  if (parts.length !== 3) return yyyyMmDd;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
