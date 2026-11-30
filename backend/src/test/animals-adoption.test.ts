import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import prisma from '../config/database';
import { createApp } from '../app';
import { getTodayDateString } from '../utils/date';

const ADOPTION_EMAIL = 'adocao.teste@exemplo.com';
const ADOPTION_PASSWORD = 'senhaSegura123';

function dateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

describe('Adoção e reativação (PRD 07 / CT04)', () => {
  let testApp: ReturnType<typeof createApp>;
  let authAgent: ReturnType<typeof request.agent>;
  let userId: number;
  const animalIds: number[] = [];

  beforeAll(async () => {
    testApp = createApp();
    const passwordHash = await bcrypt.hash(ADOPTION_PASSWORD, 10);
    const user = await prisma.user.upsert({
      where: { email: ADOPTION_EMAIL },
      update: { name: 'Voluntária Adoção', passwordHash },
      create: {
        name: 'Voluntária Adoção',
        email: ADOPTION_EMAIL,
        passwordHash,
        role: 'VOLUNTEER',
      },
    });
    userId = user.id;

    authAgent = request.agent(testApp);
    const loginRes = await authAgent
      .post('/api/auth/login')
      .send({ email: ADOPTION_EMAIL, password: ADOPTION_PASSWORD });
    expect(loginRes.status).toBe(200);
  });

  afterAll(async () => {
    if (animalIds.length > 0) {
      await prisma.movement.deleteMany({
        where: { animalId: { in: animalIds } },
      });
      await prisma.animal.deleteMany({
        where: { id: { in: animalIds } },
      });
    }
  });

  async function createAnimal(
    overrides: Partial<{
      name: string;
      status: string;
      entryDate: string;
      adoptionDate: string | null;
    }> = {}
  ) {
    const animal = await prisma.animal.create({
      data: {
        name: overrides.name ?? 'Animal para adoção',
        species: 'DOG',
        breed: 'Vira-lata',
        approxAgeMonths: 24,
        size: 'MEDIUM',
        sex: 'MALE',
        entryDate: overrides.entryDate ?? dateOffset(-30),
        status: overrides.status ?? 'AVAILABLE',
        adoptionDate: overrides.adoptionDate ?? null,
        createdById: userId,
      },
    });
    animalIds.push(animal.id);
    await prisma.movement.create({
      data: {
        animalId: animal.id,
        type: 'ENTRY',
        toStatus: overrides.status ?? 'AVAILABLE',
        date: animal.entryDate,
        userId,
      },
    });
    return animal;
  }

  it('T-ADO-01: adota animal disponível e grava a data', async () => {
    const animal = await createAnimal();
    const adoptionDate = getTodayDateString();

    const res = await authAgent
      .post(`/api/animals/${animal.id}/adopt`)
      .send({ adoptionDate, notes: 'Adoção confirmada' });

    expect(res.status).toBe(200);
    expect(res.body.animal).toMatchObject({
      id: animal.id,
      status: 'ADOPTED',
      adoptionDate,
    });
    const movement = await prisma.movement.findFirstOrThrow({
      where: { animalId: animal.id, type: 'ADOPTION' },
    });
    expect(movement).toMatchObject({
      fromStatus: 'AVAILABLE',
      toStatus: 'ADOPTED',
      date: adoptionDate,
      notes: 'Adoção confirmada',
      userId,
    });
  });

  it('T-ADO-02: adoção move o animal entre filtros e atualiza o painel', async () => {
    const animal = await createAnimal({ name: 'Mudança de lista' });
    const query = encodeURIComponent('Mudança de lista');
    const availableBefore = await authAgent.get(
      `/api/animals?status=AVAILABLE&q=${query}`
    );
    const summaryBefore = await authAgent.get('/api/animals/summary');
    expect(availableBefore.body.items.map((item: { id: number }) => item.id)).toContain(
      animal.id
    );

    const adoptRes = await authAgent
      .post(`/api/animals/${animal.id}/adopt`)
      .send({ adoptionDate: getTodayDateString() });
    expect(adoptRes.status).toBe(200);

    const availableAfter = await authAgent.get(
      `/api/animals?status=AVAILABLE&q=${query}`
    );
    const adoptedAfter = await authAgent.get(
      `/api/animals?status=ADOPTED&q=${query}`
    );
    const summaryAfter = await authAgent.get('/api/animals/summary');
    expect(availableAfter.body.items).toHaveLength(0);
    expect(adoptedAfter.body.items.map((item: { id: number }) => item.id)).toContain(
      animal.id
    );
    expect(summaryAfter.body.available).toBe(summaryBefore.body.available - 1);
    expect(summaryAfter.body.adopted).toBe(summaryBefore.body.adopted + 1);
    expect(summaryAfter.body.inShelter).toBe(summaryBefore.body.inShelter - 1);
  });

  it('T-ADO-03: detalhe mantém a entrada e inclui a adoção no histórico', async () => {
    const animal = await createAnimal();
    const res = await authAgent
      .post(`/api/animals/${animal.id}/adopt`)
      .send({ adoptionDate: getTodayDateString() });
    expect(res.status).toBe(200);

    const detail = await authAgent.get(`/api/animals/${animal.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.movements.map((item: { type: string }) => item.type)).toEqual([
      'ADOPTION',
      'ENTRY',
    ]);
  });

  it('T-ADO-04: rejeita animais em tratamento ou já adotados', async () => {
    const inTreatment = await createAnimal({ status: 'IN_TREATMENT' });
    const adopted = await createAnimal({
      status: 'ADOPTED',
      adoptionDate: getTodayDateString(),
    });

    for (const [animal, label] of [
      [inTreatment, 'Em tratamento'],
      [adopted, 'Adotado'],
    ] as const) {
      const res = await authAgent
        .post(`/api/animals/${animal.id}/adopt`)
        .send({ adoptionDate: getTodayDateString() });
      expect(res.status).toBe(409);
      expect(res.body.error).toMatchObject({
        code: 'INVALID_STATE',
        message: `Só animais disponíveis podem ser adotados. Este animal está: ${label}.`,
      });
    }
  });

  it('T-ADO-05: rejeita data inválida, futura ou anterior à entrada e notas longas', async () => {
    const animal = await createAnimal({ entryDate: getTodayDateString() });

    const missingDate = await authAgent
      .post(`/api/animals/${animal.id}/adopt`)
      .send({});
    expect(missingDate.status).toBe(400);

    const futureDate = await authAgent
      .post(`/api/animals/${animal.id}/adopt`)
      .send({ adoptionDate: dateOffset(1) });
    expect(futureDate.status).toBe(400);

    const invalidCalendarDate = await authAgent
      .post(`/api/animals/${animal.id}/adopt`)
      .send({ adoptionDate: '2026-02-31' });
    expect(invalidCalendarDate.status).toBe(400);

    const beforeEntry = await authAgent
      .post(`/api/animals/${animal.id}/adopt`)
      .send({ adoptionDate: dateOffset(-1) });
    expect(beforeEntry.status).toBe(400);

    const longNotes = await authAgent
      .post(`/api/animals/${animal.id}/adopt`)
      .send({ adoptionDate: getTodayDateString(), notes: 'x'.repeat(301) });
    expect(longNotes.status).toBe(400);
    expect(
      (await prisma.animal.findUniqueOrThrow({ where: { id: animal.id } })).status
    ).toBe('AVAILABLE');
  });

  it('T-ADO-06: duas adoções concorrentes resultam em uma só adoção', async () => {
    const animal = await createAnimal();
    const adopt = () =>
      authAgent
        .post(`/api/animals/${animal.id}/adopt`)
        .send({ adoptionDate: getTodayDateString() });

    const [first, second] = await Promise.all([adopt(), adopt()]);
    expect([first.status, second.status].sort()).toEqual([200, 409]);
    expect(
      await prisma.movement.count({
        where: { animalId: animal.id, type: 'ADOPTION' },
      })
    ).toBe(1);
  });

  it('T-ADO-07: reativação preserva adoção e registra devolução', async () => {
    const animal = await createAnimal();
    const adoptionDate = getTodayDateString();
    const adoptRes = await authAgent
      .post(`/api/animals/${animal.id}/adopt`)
      .send({ adoptionDate, notes: 'Adoção anterior' });
    expect(adoptRes.status).toBe(200);

    const returnRes = await authAgent
      .post(`/api/animals/${animal.id}/reactivate`)
      .send({ notes: 'Retornou ao abrigo' });
    expect(returnRes.status).toBe(200);
    expect(returnRes.body.animal).toMatchObject({
      status: 'AVAILABLE',
      adoptionDate: null,
    });
    const movements = await prisma.movement.findMany({
      where: { animalId: animal.id },
      orderBy: { id: 'asc' },
    });
    expect(movements.map((movement) => movement.type)).toEqual([
      'ENTRY',
      'ADOPTION',
      'RETURN',
    ]);
    expect(movements[1].notes).toBe('Adoção anterior');
    expect(movements[2]).toMatchObject({
      fromStatus: 'ADOPTED',
      toStatus: 'AVAILABLE',
      date: getTodayDateString(),
      notes: 'Retornou ao abrigo',
    });

    const notAdopted = await createAnimal();
    const invalidReturn = await authAgent
      .post(`/api/animals/${notAdopted.id}/reactivate`)
      .send({});
    expect(invalidReturn.status).toBe(409);
  });

  it('T-ADO-08: animal inexistente retorna 404 e sem login retorna 401', async () => {
    const missing = await authAgent
      .post('/api/animals/99999/adopt')
      .send({ adoptionDate: getTodayDateString() });
    expect(missing.status).toBe(404);
    const missingReturn = await authAgent
      .post('/api/animals/99999/reactivate')
      .send({});
    expect(missingReturn.status).toBe(404);

    const unauthenticatedAdopt = await request(testApp)
      .post('/api/animals/99999/adopt')
      .send({ adoptionDate: getTodayDateString() });
    expect(unauthenticatedAdopt.status).toBe(401);

    const unauthenticated = await request(testApp)
      .post('/api/animals/99999/reactivate')
      .send({});
    expect(unauthenticated.status).toBe(401);
  });

  it('T-FLX-01: fluxo de cadastro, painel, adoção e histórico pela API', async () => {
    const name = `Fluxo ponta a ponta ${Date.now()}`;
    const createRes = await authAgent
      .post('/api/animals')
      .field('name', name)
      .field('species', 'DOG')
      .field('size', 'MEDIUM')
      .field('sex', 'MALE')
      .field('ageYears', '2')
      .field('entryDate', dateOffset(-2));
    expect(createRes.status).toBe(201);
    const animalId = createRes.body.animal.id as number;
    animalIds.push(animalId);

    const encodedName = encodeURIComponent(name);
    const available = await authAgent.get(
      `/api/animals?status=AVAILABLE&q=${encodedName}`
    );
    const summaryBefore = await authAgent.get('/api/animals/summary');
    expect(available.body.items.map((item: { id: number }) => item.id)).toContain(
      animalId
    );

    const adoptionDate = getTodayDateString();
    const adoptRes = await authAgent
      .post(`/api/animals/${animalId}/adopt`)
      .send({ adoptionDate });
    expect(adoptRes.status).toBe(200);

    const availableAfter = await authAgent.get(
      `/api/animals?status=AVAILABLE&q=${encodedName}`
    );
    const adoptedAfter = await authAgent.get(
      `/api/animals?status=ADOPTED&q=${encodedName}`
    );
    const summaryAfter = await authAgent.get('/api/animals/summary');
    const detail = await authAgent.get(`/api/animals/${animalId}`);
    expect(availableAfter.body.items).toHaveLength(0);
    expect(adoptedAfter.body.items.map((item: { id: number }) => item.id)).toContain(
      animalId
    );
    expect(summaryAfter.body.available).toBe(summaryBefore.body.available - 1);
    expect(summaryAfter.body.adopted).toBe(summaryBefore.body.adopted + 1);
    expect(detail.body.movements.map((item: { type: string }) => item.type)).toEqual([
      'ADOPTION',
      'ENTRY',
    ]);
  });
});
