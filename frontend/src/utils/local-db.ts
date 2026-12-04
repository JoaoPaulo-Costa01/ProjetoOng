import type {
  Animal,
  AnimalMovement,
  AnimalSex,
  AnimalSize,
  AnimalSpecies,
  AnimalStatus,
} from './formatters';

interface StoredUser {
  id: number;
  name: string;
  email: string;
  password: string;
}

interface SessionUser {
  id: number;
  name: string;
  email: string;
}

interface StoredDatabase {
  nextAnimalId: number;
  nextMovementId: number;
  animals: Animal[];
  movements: Array<AnimalMovement & { animalId: number }>;
}

const DB_STORAGE_KEY = 'projeto_ong_local_db_v1';
const SESSION_STORAGE_KEY = 'projeto_ong_local_session_v1';
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const LOCAL_USERS: StoredUser[] = [
  {
    id: 1,
    name: 'Administrador Demo',
    email: 'admin@demo.com',
    password: 'senha12345678',
  },
  {
    id: 2,
    name: 'Maria Voluntária',
    email: 'maria@exemplo.com',
    password: 'senha12345',
  },
  {
    id: 3,
    name: 'Usuário Teste',
    email: 'teste@gmail.com',
    password: '12345678',
  },
];

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isValidCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

function createInitialDatabase(): StoredDatabase {
  const initialAnimals: Animal[] = [
    {
      id: 1,
      name: 'Thor',
      species: 'DOG',
      breed: 'Labrador',
      approxAgeMonths: 24,
      size: 'LARGE',
      sex: 'MALE',
      photoPath: '/demo/dog-1.jpg',
      entryDate: '2026-11-10',
      status: 'AVAILABLE',
      adoptionDate: null,
      notes: 'Cão muito dócil, adora passear.',
    },
    {
      id: 2,
      name: 'Bob',
      species: 'DOG',
      breed: 'Vira-lata',
      approxAgeMonths: 36,
      size: 'MEDIUM',
      sex: 'MALE',
      photoPath: '/demo/dog-2.jpg',
      entryDate: '2026-11-12',
      status: 'AVAILABLE',
      adoptionDate: null,
      notes: 'Brincalhão e sociável com outros cães.',
    },
    {
      id: 3,
      name: 'Mel',
      species: 'DOG',
      breed: 'Golden Retriever',
      approxAgeMonths: 18,
      size: 'LARGE',
      sex: 'FEMALE',
      photoPath: '/demo/dog-3.jpg',
      entryDate: '2026-11-15',
      status: 'AVAILABLE',
      adoptionDate: null,
      notes: 'Calma, ideal para famílias.',
    },
    {
      id: 4,
      name: 'Luna',
      species: 'CAT',
      breed: 'Siamês',
      approxAgeMonths: 12,
      size: 'SMALL',
      sex: 'FEMALE',
      photoPath: '/demo/cat-1.jpg',
      entryDate: '2026-11-18',
      status: 'AVAILABLE',
      adoptionDate: null,
      notes: 'Gata carinhosa e tranquila.',
    },
    {
      id: 5,
      name: 'Simba',
      species: 'CAT',
      breed: 'SRD',
      approxAgeMonths: 8,
      size: 'SMALL',
      sex: 'MALE',
      photoPath: '/demo/cat-2.jpg',
      entryDate: '2026-11-20',
      status: 'AVAILABLE',
      adoptionDate: null,
      notes: 'Filhote curioso e muito ativo.',
    },
  ];

  const initialMovements: StoredDatabase['movements'] = initialAnimals.map(
    (animal, idx) => ({
      id: idx + 1,
      animalId: animal.id,
      type: 'ENTRY',
      fromStatus: null,
      toStatus: 'AVAILABLE',
      date: animal.entryDate,
      notes: null,
      userName: 'Administrador Demo',
    })
  );

  return {
    nextAnimalId: 6,
    nextMovementId: 6,
    animals: initialAnimals,
    movements: initialMovements,
  };
}

function readDatabase(): StoredDatabase {
  const raw = window.localStorage.getItem(DB_STORAGE_KEY);
  if (!raw) {
    const initial = createInitialDatabase();
    writeDatabase(initial);
    return initial;
  }

  try {
    const parsed = JSON.parse(raw) as StoredDatabase;
    if (!Array.isArray(parsed.animals) || !Array.isArray(parsed.movements)) {
      throw new Error('Estrutura inválida');
    }
    return parsed;
  } catch {
    const initial = createInitialDatabase();
    writeDatabase(initial);
    return initial;
  }
}

function writeDatabase(db: StoredDatabase): void {
  try {
    window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      throw new Error(
        'Armazenamento local do navegador cheio. Tente usar uma foto menor ou remover registros antigos.'
      );
    }
    throw err;
  }
}

function getSession(): SessionUser | null {
  const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

function setSession(user: SessionUser | null): void {
  if (user) {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
  } else {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  }
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function errorResponse(
  status: number,
  code: string,
  message: string,
  details?: Array<{ field: string; message: string }>
): Response {
  return jsonResponse(status, {
    error: details ? { code, message, details } : { code, message },
  });
}

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

async function fileToCompressedDataUrl(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw {
      status: 415,
      code: 'UNSUPPORTED_MEDIA_TYPE',
      message: 'Formato de foto inválido. Use JPEG, PNG ou WebP.',
    };
  }
  if (file.size > MAX_PHOTO_BYTES) {
    throw {
      status: 413,
      code: 'PAYLOAD_TOO_LARGE',
      message: 'A foto deve ter no máximo 2 MB',
    };
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Erro ao ler a imagem.'));
    reader.readAsDataURL(file);
  });

  // Redimensiona no canvas para economizar espaço no localStorage
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Imagem inválida.'));
      image.src = rawDataUrl;
    });

    const maxSide = 600;
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return rawDataUrl;

    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.8);
  } catch {
    return rawDataUrl;
  }
}

function parseJsonBody(init: RequestInit): Record<string, unknown> {
  if (!init.body || typeof init.body !== 'string') return {};
  try {
    return JSON.parse(init.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function requireLocalAuth(): SessionUser | Response {
  const user = getSession();
  if (!user) {
    return errorResponse(401, 'UNAUTHENTICATED', 'Autenticação necessária');
  }
  return user;
}

export async function handleLocalApiRequest(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const rawUrl = typeof input === 'string' ? input : input.toString();
  const url = new URL(rawUrl, window.location.origin);
  const path = url.pathname;
  const method = (init.method ?? 'GET').toUpperCase();

  // Health
  if (path === '/api/health' && method === 'GET') {
    return jsonResponse(200, { status: 'ok' });
  }

  // Auth: login
  if (path === '/api/auth/login' && method === 'POST') {
    const body = parseJsonBody(init);
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');

    if (!email || !password) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Informe o e-mail e a senha');
    }

    const found = LOCAL_USERS.find(
      (u) => u.email === email && u.password === password
    );
    if (!found) {
      return errorResponse(
        401,
        'INVALID_CREDENTIALS',
        'E-mail ou senha incorretos'
      );
    }

    const sessionUser: SessionUser = {
      id: found.id,
      name: found.name,
      email: found.email,
    };
    setSession(sessionUser);
    return jsonResponse(200, { user: sessionUser });
  }

  // Auth: logout
  if (path === '/api/auth/logout' && method === 'POST') {
    const auth = requireLocalAuth();
    if (auth instanceof Response) return auth;
    setSession(null);
    return new Response(null, { status: 204 });
  }

  // Auth: me
  if (path === '/api/auth/me' && method === 'GET') {
    const auth = requireLocalAuth();
    if (auth instanceof Response) return auth;
    return jsonResponse(200, { user: auth });
  }

  // Rotas de animais exigem login
  const auth = requireLocalAuth();
  if (auth instanceof Response) return auth;

  // GET /api/animals/summary
  if (path === '/api/animals/summary' && method === 'GET') {
    const db = readDatabase();
    let available = 0;
    let inTreatment = 0;
    let adopted = 0;
    for (const a of db.animals) {
      if (a.status === 'AVAILABLE') available += 1;
      else if (a.status === 'IN_TREATMENT') inTreatment += 1;
      else if (a.status === 'ADOPTED') adopted += 1;
    }
    const inShelter = available + inTreatment;
    return jsonResponse(200, {
      total: inShelter + adopted,
      available,
      inTreatment,
      adopted,
      inShelter,
    });
  }

  // GET /api/animals
  if (path === '/api/animals' && method === 'GET') {
    const statusParam = url.searchParams.get('status') || undefined;
    const speciesParam = url.searchParams.get('species') || undefined;
    const qParam = url.searchParams.get('q')?.trim() || undefined;
    const page = Number(url.searchParams.get('page') || '1');
    const pageSize = Number(url.searchParams.get('pageSize') || '20');

    if (
      statusParam &&
      !['AVAILABLE', 'IN_TREATMENT', 'ADOPTED'].includes(statusParam)
    ) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Status inválido');
    }
    if (speciesParam && !['DOG', 'CAT', 'OTHER'].includes(speciesParam)) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Espécie inválida');
    }
    if (!Number.isInteger(page) || page < 1) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Página inválida');
    }
    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 50) {
      return errorResponse(
        400,
        'VALIDATION_ERROR',
        'Tamanho de página deve ser entre 1 e 50'
      );
    }

    const db = readDatabase();
    const qNorm = qParam ? normalizeSearchText(qParam) : null;

    const filtered = db.animals
      .filter((animal) => {
        if (statusParam && animal.status !== statusParam) return false;
        if (speciesParam && animal.species !== speciesParam) return false;
        if (qNorm) {
          const nameMatch = normalizeSearchText(animal.name).includes(qNorm);
          const breedMatch = animal.breed
            ? normalizeSearchText(animal.breed).includes(qNorm)
            : false;
          if (!nameMatch && !breedMatch) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.entryDate !== b.entryDate) {
          return b.entryDate.localeCompare(a.entryDate);
        }
        return b.id - a.id;
      });

    const total = filtered.length;
    const totalPages = Math.ceil(total / pageSize);
    const start = (page - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize);

    return jsonResponse(200, {
      items,
      page,
      pageSize,
      total,
      totalPages,
    });
  }

  // POST /api/animals
  if (path === '/api/animals' && method === 'POST') {
    if (!(init.body instanceof FormData)) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Envie os dados em FormData');
    }

    const form = init.body;
    const name = String(form.get('name') ?? '').trim();
    const species = String(form.get('species') ?? '') as AnimalSpecies;
    const size = String(form.get('size') ?? '') as AnimalSize;
    const sex = String(form.get('sex') ?? '') as AnimalSex;
    const breedRaw = String(form.get('breed') ?? '').trim();
    const ageYearsRaw = String(form.get('ageYears') ?? '').trim();
    const ageMonthsRaw = String(form.get('ageMonths') ?? '').trim();
    const entryDate = String(form.get('entryDate') ?? '').trim();
    const notesRaw = String(form.get('notes') ?? '').trim();
    const photoFile = form.get('photo');

    const details: Array<{ field: string; message: string }> = [];
    if (name.length < 2 || name.length > 60) {
      details.push({
        field: 'name',
        message: 'Informe o nome (2 a 60 letras)',
      });
    }
    if (!['DOG', 'CAT', 'OTHER'].includes(species)) {
      details.push({ field: 'species', message: 'Selecione a espécie' });
    }
    if (!['SMALL', 'MEDIUM', 'LARGE'].includes(size)) {
      details.push({ field: 'size', message: 'Selecione o porte' });
    }
    if (!['MALE', 'FEMALE'].includes(sex)) {
      details.push({ field: 'sex', message: 'Selecione o sexo' });
    }
    if (breedRaw.length > 60) {
      details.push({
        field: 'breed',
        message: 'A raça deve ter no máximo 60 caracteres',
      });
    }
    if (!ageYearsRaw && !ageMonthsRaw) {
      details.push({
        field: 'ageYears',
        message: 'Informe a idade em anos e/ou meses',
      });
    }
    const years = ageYearsRaw ? Number(ageYearsRaw) : 0;
    const months = ageMonthsRaw ? Number(ageMonthsRaw) : 0;
    if (
      ageYearsRaw &&
      (!Number.isInteger(years) || years < 0 || years > 30)
    ) {
      details.push({
        field: 'ageYears',
        message: 'Anos deve ser um número inteiro entre 0 e 30',
      });
    }
    if (
      ageMonthsRaw &&
      (!Number.isInteger(months) || months < 0 || months > 11)
    ) {
      details.push({
        field: 'ageMonths',
        message: 'Meses deve ser um número inteiro entre 0 e 11',
      });
    }
    if (!isValidCalendarDate(entryDate)) {
      details.push({
        field: 'entryDate',
        message: 'Informe uma data de entrada válida (AAAA-MM-DD)',
      });
    } else if (entryDate > getTodayDateString()) {
      details.push({
        field: 'entryDate',
        message: 'A data de entrada não pode ser futura',
      });
    }
    if (notesRaw.length > 500) {
      details.push({
        field: 'notes',
        message: 'As observações devem ter no máximo 500 caracteres',
      });
    }

    if (details.length > 0) {
      return errorResponse(400, 'VALIDATION_ERROR', details[0].message, details);
    }

    let photoPath: string | null = null;
    if (photoFile instanceof File && photoFile.size > 0) {
      try {
        photoPath = await fileToCompressedDataUrl(photoFile);
      } catch (err: unknown) {
        const e = err as { status?: number; code?: string; message?: string };
        return errorResponse(
          e.status ?? 400,
          e.code ?? 'VALIDATION_ERROR',
          e.message ?? 'Erro ao processar a foto'
        );
      }
    }

    const db = readDatabase();
    const newAnimal: Animal = {
      id: db.nextAnimalId++,
      name,
      species,
      breed: breedRaw || null,
      approxAgeMonths: years * 12 + months,
      size,
      sex,
      photoPath,
      entryDate,
      status: 'AVAILABLE',
      adoptionDate: null,
      notes: notesRaw || null,
    };

    db.animals.push(newAnimal);
    db.movements.push({
      id: db.nextMovementId++,
      animalId: newAnimal.id,
      type: 'ENTRY',
      fromStatus: null,
      toStatus: 'AVAILABLE',
      date: entryDate,
      notes: null,
      userName: auth.name,
    });

    try {
      writeDatabase(db);
    } catch (err) {
      return errorResponse(
        507,
        'STORAGE_FULL',
        err instanceof Error ? err.message : 'Armazenamento local cheio.'
      );
    }

    return jsonResponse(201, { animal: newAnimal });
  }

  // Rotas com :id
  const adoptMatch = path.match(/^\/api\/animals\/(\d+)\/adopt$/);
  if (adoptMatch && method === 'POST') {
    const id = Number(adoptMatch[1]);
    const db = readDatabase();
    const animal = db.animals.find((a) => a.id === id);
    if (!animal) {
      return errorResponse(404, 'NOT_FOUND', 'Animal não encontrado');
    }

    if (animal.status !== 'AVAILABLE') {
      const statusLabel =
        animal.status === 'IN_TREATMENT' ? 'Em tratamento' : 'Adotado';
      return errorResponse(
        409,
        'INVALID_STATE',
        `Só animais disponíveis podem ser adotados. Este animal está: ${statusLabel}.`
      );
    }

    const body = parseJsonBody(init);
    const adoptionDate = String(body.adoptionDate ?? '').trim();
    const notes = String(body.notes ?? '').trim();

    if (!isValidCalendarDate(adoptionDate)) {
      return errorResponse(
        400,
        'VALIDATION_ERROR',
        'Informe uma data de adoção válida'
      );
    }
    if (adoptionDate > getTodayDateString()) {
      return errorResponse(
        400,
        'VALIDATION_ERROR',
        'A data de adoção não pode ser futura'
      );
    }
    if (adoptionDate < animal.entryDate) {
      return errorResponse(
        400,
        'VALIDATION_ERROR',
        'A data de adoção não pode ser anterior à data de entrada'
      );
    }
    if (notes.length > 300) {
      return errorResponse(
        400,
        'VALIDATION_ERROR',
        'As observações devem ter no máximo 300 caracteres'
      );
    }

    animal.status = 'ADOPTED';
    animal.adoptionDate = adoptionDate;
    db.movements.push({
      id: db.nextMovementId++,
      animalId: animal.id,
      type: 'ADOPTION',
      fromStatus: 'AVAILABLE',
      toStatus: 'ADOPTED',
      date: adoptionDate,
      notes: notes || null,
      userName: auth.name,
    });
    writeDatabase(db);

    return jsonResponse(200, { animal });
  }

  const reactivateMatch = path.match(/^\/api\/animals\/(\d+)\/reactivate$/);
  if (reactivateMatch && method === 'POST') {
    const id = Number(reactivateMatch[1]);
    const db = readDatabase();
    const animal = db.animals.find((a) => a.id === id);
    if (!animal) {
      return errorResponse(404, 'NOT_FOUND', 'Animal não encontrado');
    }

    if (animal.status !== 'ADOPTED') {
      return errorResponse(
        409,
        'INVALID_STATE',
        'Só animais adotados podem ser reativados.'
      );
    }

    const body = parseJsonBody(init);
    const notes = String(body.notes ?? '').trim();
    if (notes.length > 300) {
      return errorResponse(
        400,
        'VALIDATION_ERROR',
        'O motivo deve ter no máximo 300 caracteres'
      );
    }

    animal.status = 'AVAILABLE';
    animal.adoptionDate = null;
    db.movements.push({
      id: db.nextMovementId++,
      animalId: animal.id,
      type: 'RETURN',
      fromStatus: 'ADOPTED',
      toStatus: 'AVAILABLE',
      date: getTodayDateString(),
      notes: notes || null,
      userName: auth.name,
    });
    writeDatabase(db);

    return jsonResponse(200, { animal });
  }

  const detailMatch = path.match(/^\/api\/animals\/(\d+)$/);
  if (detailMatch && method === 'GET') {
    const id = Number(detailMatch[1]);
    const db = readDatabase();
    const animal = db.animals.find((a) => a.id === id);
    if (!animal) {
      return errorResponse(404, 'NOT_FOUND', 'Animal não encontrado');
    }

    const movements: AnimalMovement[] = db.movements
      .filter((m) => m.animalId === id)
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.id - a.id;
      })
      .map(({ animalId: _animalId, ...mov }) => mov);

    return jsonResponse(200, { animal, movements });
  }

  if (detailMatch && method === 'PATCH') {
    const id = Number(detailMatch[1]);
    const db = readDatabase();
    const animal = db.animals.find((a) => a.id === id);
    if (!animal) {
      return errorResponse(404, 'NOT_FOUND', 'Animal não encontrado');
    }

    if (!(init.body instanceof FormData)) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Envie os dados em FormData');
    }

    const form = init.body;
    const requestedStatus = form.has('status')
      ? (String(form.get('status')) as AnimalStatus)
      : undefined;

    if (requestedStatus && requestedStatus !== animal.status) {
      if (animal.status === 'ADOPTED') {
        return errorResponse(
          409,
          'INVALID_STATE',
          'Este animal foi adotado. Use Reativar.'
        );
      }
      if (requestedStatus === 'ADOPTED') {
        return errorResponse(
          409,
          'INVALID_STATE',
          'Para marcar como adotado, use a ação Marcar como adotado.'
        );
      }
      if (!['AVAILABLE', 'IN_TREATMENT'].includes(requestedStatus)) {
        return errorResponse(400, 'VALIDATION_ERROR', 'Situação inválida');
      }
    }

    const name = form.has('name')
      ? String(form.get('name')).trim()
      : animal.name;
    const species = form.has('species')
      ? (String(form.get('species')) as AnimalSpecies)
      : animal.species;
    const size = form.has('size')
      ? (String(form.get('size')) as AnimalSize)
      : animal.size;
    const sex = form.has('sex')
      ? (String(form.get('sex')) as AnimalSex)
      : animal.sex;
    const breed = form.has('breed')
      ? String(form.get('breed')).trim() || null
      : animal.breed;
    const notes = form.has('notes')
      ? String(form.get('notes')).trim() || null
      : animal.notes;
    const entryDate = form.has('entryDate')
      ? String(form.get('entryDate')).trim()
      : animal.entryDate;
    const statusNote = form.has('statusNote')
      ? String(form.get('statusNote')).trim()
      : '';

    const details: Array<{ field: string; message: string }> = [];
    if (name.length < 2 || name.length > 60) {
      details.push({ field: 'name', message: 'Informe o nome (2 a 60 letras)' });
    }
    if (!['DOG', 'CAT', 'OTHER'].includes(species)) {
      details.push({ field: 'species', message: 'Selecione a espécie' });
    }
    if (!['SMALL', 'MEDIUM', 'LARGE'].includes(size)) {
      details.push({ field: 'size', message: 'Selecione o porte' });
    }
    if (!['MALE', 'FEMALE'].includes(sex)) {
      details.push({ field: 'sex', message: 'Selecione o sexo' });
    }
    if (breed && breed.length > 60) {
      details.push({
        field: 'breed',
        message: 'A raça deve ter no máximo 60 caracteres',
      });
    }
    if (notes && notes.length > 500) {
      details.push({
        field: 'notes',
        message: 'As observações devem ter no máximo 500 caracteres',
      });
    }
    if (!isValidCalendarDate(entryDate)) {
      details.push({
        field: 'entryDate',
        message: 'Informe uma data de entrada válida (AAAA-MM-DD)',
      });
    } else if (entryDate > getTodayDateString()) {
      details.push({
        field: 'entryDate',
        message: 'A data de entrada não pode ser futura',
      });
    } else if (animal.adoptionDate && entryDate > animal.adoptionDate) {
      details.push({
        field: 'entryDate',
        message: 'A data de entrada não pode ser posterior à data de adoção',
      });
    }
    if (statusNote.length > 300) {
      details.push({
        field: 'statusNote',
        message: 'O motivo deve ter no máximo 300 caracteres',
      });
    }

    let approxAgeMonths = animal.approxAgeMonths;
    if (form.has('ageYears') || form.has('ageMonths')) {
      const yRaw = String(form.get('ageYears') ?? '').trim();
      const mRaw = String(form.get('ageMonths') ?? '').trim();
      if (!yRaw && !mRaw) {
        details.push({
          field: 'ageYears',
          message: 'Informe a idade em anos e/ou meses',
        });
      } else {
        const y = yRaw ? Number(yRaw) : 0;
        const m = mRaw ? Number(mRaw) : 0;
        if (!Number.isInteger(y) || y < 0 || y > 30) {
          details.push({
            field: 'ageYears',
            message: 'Anos deve ser um número inteiro entre 0 e 30',
          });
        }
        if (!Number.isInteger(m) || m < 0 || m > 11) {
          details.push({
            field: 'ageMonths',
            message: 'Meses deve ser um número inteiro entre 0 e 11',
          });
        }
        approxAgeMonths = y * 12 + m;
      }
    }

    if (details.length > 0) {
      return errorResponse(400, 'VALIDATION_ERROR', details[0].message, details);
    }

    const photoFile = form.get('photo');
    if (photoFile instanceof File && photoFile.size > 0) {
      try {
        animal.photoPath = await fileToCompressedDataUrl(photoFile);
      } catch (err: unknown) {
        const e = err as { status?: number; code?: string; message?: string };
        return errorResponse(
          e.status ?? 400,
          e.code ?? 'VALIDATION_ERROR',
          e.message ?? 'Erro ao processar a foto'
        );
      }
    }

    const previousStatus = animal.status;
    animal.name = name;
    animal.species = species;
    animal.size = size;
    animal.sex = sex;
    animal.breed = breed;
    animal.notes = notes;
    animal.entryDate = entryDate;
    animal.approxAgeMonths = approxAgeMonths;

    if (requestedStatus && requestedStatus !== previousStatus) {
      animal.status = requestedStatus;
      db.movements.push({
        id: db.nextMovementId++,
        animalId: animal.id,
        type: 'STATUS_CHANGE',
        fromStatus: previousStatus,
        toStatus: requestedStatus,
        date: getTodayDateString(),
        notes: statusNote || null,
        userName: auth.name,
      });
    }

    try {
      writeDatabase(db);
    } catch (err) {
      return errorResponse(
        507,
        'STORAGE_FULL',
        err instanceof Error ? err.message : 'Armazenamento local cheio.'
      );
    }

    return jsonResponse(200, { animal });
  }

  return errorResponse(404, 'NOT_FOUND', 'Rota não encontrada');
}
