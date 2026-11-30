import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import prisma from '../config/database';
import app from '../app';

const LIS_EMAIL = 'listagem.teste@exemplo.com';
const LIS_PASSWORD = 'senhaSegura123';

describe('Listagem, filtros, painel e detalhe (PRD 05 / CT03)', () => {
  let authAgent: ReturnType<typeof request.agent>;
  let userId: number;
  let thorId: number;

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash(LIS_PASSWORD, 10);
    const user = await prisma.user.upsert({
      where: { email: LIS_EMAIL },
      update: { name: 'Ana Voluntária', passwordHash },
      create: {
        name: 'Ana Voluntária',
        email: LIS_EMAIL,
        passwordHash,
        role: 'VOLUNTEER',
      },
    });
    userId = user.id;

    // Limpa animais e movimentações para contagens determinísticas
    await prisma.movement.deleteMany();
    await prisma.animal.deleteMany();

    // Cria 25 animais disponíveis (para testar paginação 20 + 5), 2 em tratamento, 1 adotado
    for (let i = 1; i <= 25; i++) {
      const isThor = i === 1;
      const isTHOR = i === 2;
      const isPoodle = i === 3;
      const name = isThor ? 'Thor' : isTHOR ? 'THOR' : `Cãozinho ${i}`;
      const species = i % 3 === 0 ? 'CAT' : 'DOG';
      const breed = isPoodle ? 'Poodle Toy' : 'Vira-lata';
      const day = String(((i - 1) % 28) + 1).padStart(2, '0');
      const entryDate = `2026-10-${day}`;

      const created = await prisma.animal.create({
        data: {
          name,
          species,
          breed,
          approxAgeMonths: 12 + i,
          size: 'MEDIUM',
          sex: i % 2 === 0 ? 'FEMALE' : 'MALE',
          entryDate,
          status: 'AVAILABLE',
          createdById: userId,
        },
      });

      if (isThor) {
        thorId = created.id;
        await prisma.movement.create({
          data: {
            animalId: created.id,
            type: 'ENTRY',
            toStatus: 'AVAILABLE',
            date: '2026-10-01',
            notes: 'Resgate inicial',
            userId,
          },
        });
        await prisma.movement.create({
          data: {
            animalId: created.id,
            type: 'STATUS_CHANGE',
            fromStatus: 'IN_TREATMENT',
            toStatus: 'AVAILABLE',
            date: '2026-10-10',
            notes: 'Liberado após consulta',
            userId,
          },
        });
      }
    }

    await prisma.animal.create({
      data: {
        name: 'Max Tratamento',
        species: 'DOG',
        breed: 'Beagle',
        approxAgeMonths: 24,
        size: 'MEDIUM',
        sex: 'MALE',
        entryDate: '2026-09-10',
        status: 'IN_TREATMENT',
        createdById: userId,
      },
    });

    await prisma.animal.create({
      data: {
        name: 'Nina Tratamento',
        species: 'CAT',
        breed: 'Siamês',
        approxAgeMonths: 10,
        size: 'SMALL',
        sex: 'FEMALE',
        entryDate: '2026-09-12',
        status: 'IN_TREATMENT',
        createdById: userId,
      },
    });

    await prisma.animal.create({
      data: {
        name: 'Mel Adotada',
        species: 'DOG',
        breed: 'Golden',
        approxAgeMonths: 36,
        size: 'LARGE',
        sex: 'FEMALE',
        entryDate: '2026-08-01',
        status: 'ADOPTED',
        adoptionDate: '2026-09-01',
        createdById: userId,
      },
    });

    authAgent = request.agent(app);
    const loginRes = await authAgent
      .post('/api/auth/login')
      .send({ email: LIS_EMAIL, password: LIS_PASSWORD });
    expect(loginRes.status).toBe(200);
  });

  it('T-LIS-01: status=AVAILABLE devolve somente disponíveis (CT03)', async () => {
    const res = await authAgent.get('/api/animals?status=AVAILABLE');

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(25);
    expect(res.body.items.every((a: { status: string }) => a.status === 'AVAILABLE')).toBe(true);
  });

  it('T-LIS-02: filtra demais status, sem status (todos) e por species', async () => {
    const inTreatmentRes = await authAgent.get('/api/animals?status=IN_TREATMENT');
    expect(inTreatmentRes.status).toBe(200);
    expect(inTreatmentRes.body.total).toBe(2);

    const adoptedRes = await authAgent.get('/api/animals?status=ADOPTED');
    expect(adoptedRes.status).toBe(200);
    expect(adoptedRes.body.total).toBe(1);

    const allRes = await authAgent.get('/api/animals');
    expect(allRes.status).toBe(200);
    expect(allRes.body.total).toBe(28);

    const catsInTreatment = await authAgent.get('/api/animals?status=IN_TREATMENT&species=CAT');
    expect(catsInTreatment.status).toBe(200);
    expect(catsInTreatment.body.total).toBe(1);
    expect(catsInTreatment.body.items[0].name).toBe('Nina Tratamento');
  });

  it('T-LIS-03: busca q por nome (case-insensitive) e por raça, e filtros combinados', async () => {
    const thorRes = await authAgent.get('/api/animals?status=AVAILABLE&q=tho');
    expect(thorRes.status).toBe(200);
    expect(thorRes.body.total).toBe(2);
    const names = thorRes.body.items.map((a: { name: string }) => a.name);
    expect(names).toContain('Thor');
    expect(names).toContain('THOR');

    const breedRes = await authAgent.get('/api/animals?q=poodle');
    expect(breedRes.status).toBe(200);
    expect(breedRes.body.total).toBe(1);
    expect(breedRes.body.items[0].breed).toBe('Poodle Toy');
  });

  it('T-LIS-04: paginação (25 itens -> 20 + 5) e ordenação por entryDate desc e id desc', async () => {
    const page1 = await authAgent.get('/api/animals?status=AVAILABLE&page=1&pageSize=20');
    expect(page1.status).toBe(200);
    expect(page1.body.items).toHaveLength(20);
    expect(page1.body.total).toBe(25);
    expect(page1.body.totalPages).toBe(2);

    const page2 = await authAgent.get('/api/animals?status=AVAILABLE&page=2&pageSize=20');
    expect(page2.status).toBe(200);
    expect(page2.body.items).toHaveLength(5);

    const dates: string[] = page1.body.items.map((a: { entryDate: string }) => a.entryDate);
    for (let i = 1; i < dates.length; i++) {
      expect(dates[i - 1] >= dates[i]).toBe(true);
    }
  });

  it('T-LIS-05: valores inválidos nos parâmetros retornam 400', async () => {
    expect((await authAgent.get('/api/animals?status=INVALID')).status).toBe(400);
    expect((await authAgent.get('/api/animals?species=BIRD')).status).toBe(400);
    expect((await authAgent.get('/api/animals?page=0')).status).toBe(400);
    expect((await authAgent.get('/api/animals?pageSize=51')).status).toBe(400);
    expect((await authAgent.get(`/api/animals?q=${'a'.repeat(61)}`)).status).toBe(400);
  });

  it('T-LIS-06: summary bate com a contagem real e /summary não é tratado como :id', async () => {
    const res = await authAgent.get('/api/animals/summary');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      total: 28,
      available: 25,
      inTreatment: 2,
      adopted: 1,
      inShelter: 27,
    });
  });

  it('T-LIS-07: detalhe retorna movements ordenadas sem e-mail e id inexistente retorna 404', async () => {
    const detailRes = await authAgent.get(`/api/animals/${thorId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.animal.name).toBe('Thor');
    expect(detailRes.body.movements).toHaveLength(2);
    expect(detailRes.body.movements[0].date).toBe('2026-10-10');
    expect(detailRes.body.movements[1].date).toBe('2026-10-01');
    expect(detailRes.body.movements[0].userName).toBe('Ana Voluntária');
    expect(JSON.stringify(detailRes.body)).not.toContain(LIS_EMAIL);

    const notFoundRes = await authAgent.get('/api/animals/99999');
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body.error.code).toBe('NOT_FOUND');
  });

  it('T-LIS-08: endpoints sem login retornam 401', async () => {
    expect((await request(app).get('/api/animals')).status).toBe(401);
    expect((await request(app).get('/api/animals/summary')).status).toBe(401);
    expect((await request(app).get(`/api/animals/${thorId}`)).status).toBe(401);
  });
});
