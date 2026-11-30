import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import os from 'os';
import path from 'path';
import prisma from '../config/database';
import { createApp } from '../app';
import { getTodayDateString } from '../utils/date';

const EDIT_EMAIL = 'edicao.teste@exemplo.com';
const EDIT_PASSWORD = 'senhaSegura123';

describe('Edição de animal (PRD 06 / CT05)', () => {
  let tmpUploadsDir: string;
  let testApp: ReturnType<typeof createApp>;
  let authAgent: ReturnType<typeof request.agent>;
  let userId: number;
  const animalIds: number[] = [];

  beforeAll(async () => {
    tmpUploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projeto-ong-edicao-'));
    testApp = createApp({ uploadsDir: tmpUploadsDir });

    const passwordHash = await bcrypt.hash(EDIT_PASSWORD, 10);
    const user = await prisma.user.upsert({
      where: { email: EDIT_EMAIL },
      update: { name: 'Voluntária Edição', passwordHash },
      create: {
        name: 'Voluntária Edição',
        email: EDIT_EMAIL,
        passwordHash,
        role: 'VOLUNTEER',
      },
    });
    userId = user.id;

    authAgent = request.agent(testApp);
    const loginRes = await authAgent
      .post('/api/auth/login')
      .send({ email: EDIT_EMAIL, password: EDIT_PASSWORD });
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
    fs.rmSync(tmpUploadsDir, { recursive: true, force: true });
  });

  async function createAnimal(
    overrides: Partial<{
      name: string;
      approxAgeMonths: number;
      status: string;
      adoptionDate: string | null;
      photoPath: string | null;
    }> = {}
  ) {
    const animal = await prisma.animal.create({
      data: {
        name: overrides.name ?? 'Luna Edição',
        species: 'DOG',
        breed: 'Vira-lata',
        approxAgeMonths: overrides.approxAgeMonths ?? 27,
        size: 'MEDIUM',
        sex: 'FEMALE',
        photoPath: overrides.photoPath ?? null,
        entryDate: '2026-10-01',
        status: overrides.status ?? 'AVAILABLE',
        adoptionDate: overrides.adoptionDate ?? null,
        notes: 'Observação anterior',
        createdById: userId,
      },
    });
    animalIds.push(animal.id);
    return animal;
  }

  it('T-EDI-01: atualiza e persiste as observações', async () => {
    const animal = await createAnimal();

    const res = await authAgent
      .patch(`/api/animals/${animal.id}`)
      .field('notes', 'Precisa de acompanhamento');

    expect(res.status).toBe(200);
    expect(res.body.animal.notes).toBe('Precisa de acompanhamento');
    expect(
      (await prisma.animal.findUniqueOrThrow({ where: { id: animal.id } })).notes
    ).toBe('Precisa de acompanhamento');
  });

  it('T-EDI-02: recalcula approxAgeMonths a partir da idade enviada', async () => {
    const animal = await createAnimal();

    const res = await authAgent
      .patch(`/api/animals/${animal.id}`)
      .field('ageYears', '2')
      .field('ageMonths', '6');

    expect(res.status).toBe(200);
    expect(res.body.animal.approxAgeMonths).toBe(30);
  });

  it('T-EDI-03: mudança de status cria uma movimentação com motivo', async () => {
    const animal = await createAnimal();

    const res = await authAgent
      .patch(`/api/animals/${animal.id}`)
      .field('status', 'IN_TREATMENT')
      .field('statusNote', 'Consulta veterinária');

    expect(res.status).toBe(200);
    expect(res.body.animal.status).toBe('IN_TREATMENT');
    const movements = await prisma.movement.findMany({
      where: { animalId: animal.id },
    });
    expect(movements).toHaveLength(1);
    expect(movements[0]).toMatchObject({
      type: 'STATUS_CHANGE',
      fromStatus: 'AVAILABLE',
      toStatus: 'IN_TREATMENT',
      date: getTodayDateString(),
      notes: 'Consulta veterinária',
      userId,
    });
  });

  it('T-EDI-04: não permite adotar pela edição nem alterar animal já adotado', async () => {
    const available = await createAnimal();
    const adopted = await createAnimal({
      name: 'Adotado Edição',
      status: 'ADOPTED',
      adoptionDate: '2026-10-15',
    });

    const adoptRes = await authAgent
      .patch(`/api/animals/${available.id}`)
      .field('name', 'Nome não deve persistir')
      .field('status', 'ADOPTED');
    expect(adoptRes.status).toBe(409);
    expect(adoptRes.body.error).toMatchObject({
      code: 'INVALID_STATE',
      message: 'Para marcar como adotado, use a ação Marcar como adotado.',
    });
    expect(
      (await prisma.animal.findUniqueOrThrow({ where: { id: available.id } })).name
    ).toBe('Luna Edição');

    const reactivateRes = await authAgent
      .patch(`/api/animals/${adopted.id}`)
      .field('status', 'AVAILABLE');
    expect(reactivateRes.status).toBe(409);
    expect(reactivateRes.body.error).toMatchObject({
      code: 'INVALID_STATE',
      message: 'Este animal foi adotado. Use Reativar.',
    });
  });

  it('T-EDI-05: texto vazio vira null e validações de cadastro continuam valendo', async () => {
    const animal = await createAnimal();

    const emptyTextRes = await authAgent
      .patch(`/api/animals/${animal.id}`)
      .field('breed', '')
      .field('notes', '');
    expect(emptyTextRes.status).toBe(200);
    expect(emptyTextRes.body.animal.breed).toBeNull();
    expect(emptyTextRes.body.animal.notes).toBeNull();

    const invalidNameRes = await authAgent
      .patch(`/api/animals/${animal.id}`)
      .field('name', '');
    expect(invalidNameRes.status).toBe(400);

    const adopted = await createAnimal({
      status: 'ADOPTED',
      adoptionDate: '2026-10-15',
    });
    const invalidEntryDateRes = await authAgent
      .patch(`/api/animals/${adopted.id}`)
      .field('entryDate', '2026-10-16');
    expect(invalidEntryDateRes.status).toBe(400);
    expect(invalidEntryDateRes.body.error.code).toBe('VALIDATION_ERROR');

    const invalidReasonRes = await authAgent
      .patch(`/api/animals/${animal.id}`)
      .field('status', 'IN_TREATMENT')
      .field('statusNote', 'x'.repeat(301));
    expect(invalidReasonRes.status).toBe(400);
    expect(invalidReasonRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('troca a foto e só remove a foto anterior depois de salvar', async () => {
    const previousPath = '/uploads/anterior.jpg';
    fs.writeFileSync(path.join(tmpUploadsDir, 'anterior.jpg'), 'foto antiga');
    const animal = await createAnimal({ photoPath: previousPath });

    const res = await authAgent
      .patch(`/api/animals/${animal.id}`)
      .attach('photo', Buffer.from([0xff, 0xd8, 0xff, 0xe0]), {
        filename: 'nova.jpg',
        contentType: 'image/jpeg',
      });

    expect(res.status).toBe(200);
    expect(res.body.animal.photoPath).toMatch(/^\/uploads\/.+\.jpg$/);
    expect(fs.existsSync(path.join(tmpUploadsDir, 'anterior.jpg'))).toBe(false);
    expect(
      fs.existsSync(
        path.join(tmpUploadsDir, path.basename(res.body.animal.photoPath))
      )
    ).toBe(true);
  });

  it('T-EDI-06: animal inexistente retorna 404 e edição sem login retorna 401', async () => {
    const missingRes = await authAgent.patch('/api/animals/99999').field('notes', 'x');
    expect(missingRes.status).toBe(404);
    expect(missingRes.body.error.code).toBe('NOT_FOUND');

    const unauthRes = await request(testApp)
      .patch('/api/animals/99999')
      .field('notes', 'x');
    expect(unauthRes.status).toBe(401);
    expect(unauthRes.body.error.code).toBe('UNAUTHENTICATED');
  });
});
