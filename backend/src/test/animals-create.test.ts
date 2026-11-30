import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import os from 'os';
import path from 'path';
import prisma from '../config/database';
import { createApp } from '../app';

const CAD_EMAIL = 'cadastro.teste@exemplo.com';
const CAD_PASSWORD = 'senhaSegura123';

function getFutureDateString(): string {
  const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  const year = tomorrow.getFullYear();
  const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
  const day = String(tomorrow.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

describe('Cadastro de animal (PRD 04 / CT02)', () => {
  let tmpUploadsDir: string;
  let testApp: ReturnType<typeof createApp>;
  let authAgent: ReturnType<typeof request.agent>;

  beforeAll(async () => {
    tmpUploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projeto-ong-uploads-'));
    testApp = createApp({ uploadsDir: tmpUploadsDir });

    const passwordHash = await bcrypt.hash(CAD_PASSWORD, 10);
    await prisma.user.upsert({
      where: { email: CAD_EMAIL },
      update: { name: 'Voluntário Cadastro', passwordHash },
      create: {
        name: 'Voluntário Cadastro',
        email: CAD_EMAIL,
        passwordHash,
        role: 'VOLUNTEER',
      },
    });

    authAgent = request.agent(testApp);
    const loginRes = await authAgent
      .post('/api/auth/login')
      .send({ email: CAD_EMAIL, password: CAD_PASSWORD });
    expect(loginRes.status).toBe(200);
  });

  afterAll(() => {
    fs.rmSync(tmpUploadsDir, { recursive: true, force: true });
  });

  it('T-CAD-01: cadastro válido retorna 201, status AVAILABLE e cria 1 Movement ENTRY (CT02)', async () => {
    const res = await authAgent
      .post('/api/animals')
      .field('name', 'Thor')
      .field('species', 'DOG')
      .field('size', 'LARGE')
      .field('sex', 'MALE')
      .field('breed', 'Labrador')
      .field('ageYears', '1')
      .field('ageMonths', '6')
      .field('entryDate', '2026-10-01')
      .field('notes', 'Muito dócil');

    expect(res.status).toBe(201);
    expect(res.body.animal).toMatchObject({
      name: 'Thor',
      species: 'DOG',
      size: 'LARGE',
      sex: 'MALE',
      breed: 'Labrador',
      approxAgeMonths: 18,
      status: 'AVAILABLE',
      entryDate: '2026-10-01',
    });

    const movements = await prisma.movement.findMany({
      where: { animalId: res.body.animal.id },
    });
    expect(movements).toHaveLength(1);
    expect(movements[0]).toMatchObject({
      type: 'ENTRY',
      toStatus: 'AVAILABLE',
      date: '2026-10-01',
    });
  });

  it('T-CAD-02: 2 anos e 3 meses calcula approxAgeMonths = 27', async () => {
    const res = await authAgent
      .post('/api/animals')
      .field('name', 'Luna')
      .field('species', 'CAT')
      .field('size', 'SMALL')
      .field('sex', 'FEMALE')
      .field('ageYears', '2')
      .field('ageMonths', '3')
      .field('entryDate', '2026-10-02');

    expect(res.status).toBe(201);
    expect(res.body.animal.approxAgeMonths).toBe(27);
  });

  it('T-CAD-03: campo obrigatório ausente e data futura retornam 400 sem salvar', async () => {
    const countBefore = await prisma.animal.count();

    const missingNameRes = await authAgent
      .post('/api/animals')
      .field('species', 'DOG')
      .field('size', 'SMALL')
      .field('sex', 'MALE')
      .field('ageYears', '1')
      .field('entryDate', '2026-10-02');
    expect(missingNameRes.status).toBe(400);
    expect(missingNameRes.body.error.code).toBe('VALIDATION_ERROR');

    const futureDateRes = await authAgent
      .post('/api/animals')
      .field('name', 'Bolinha')
      .field('species', 'DOG')
      .field('size', 'SMALL')
      .field('sex', 'MALE')
      .field('ageYears', '1')
      .field('entryDate', getFutureDateString());
    expect(futureDateRes.status).toBe(400);
    expect(futureDateRes.body.error.code).toBe('VALIDATION_ERROR');

    const countAfter = await prisma.animal.count();
    expect(countAfter).toBe(countBefore);
  });

  it('T-CAD-04: foto JPEG ok preenche photoPath e exige login; >2MB retorna 413; .pdf retorna 415 sem criar animal', async () => {
    const smallJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

    const okRes = await authAgent
      .post('/api/animals')
      .field('name', 'Pipoca')
      .field('species', 'DOG')
      .field('size', 'MEDIUM')
      .field('sex', 'FEMALE')
      .field('ageMonths', '8')
      .field('entryDate', '2026-10-03')
      .attach('photo', smallJpeg, {
        filename: 'pipoca.jpg',
        contentType: 'image/jpeg',
      });

    expect(okRes.status).toBe(201);
    expect(okRes.body.animal.photoPath).toMatch(/^\/uploads\/.+\.jpg$/);

    // /uploads exige login
    const unauthPhotoRes = await request(testApp).get(okRes.body.animal.photoPath);
    expect(unauthPhotoRes.status).toBe(401);

    const authPhotoRes = await authAgent.get(okRes.body.animal.photoPath);
    expect(authPhotoRes.status).toBe(200);

    const countBefore = await prisma.animal.count();

    // Foto > 2 MB -> 413
    const bigBuffer = Buffer.alloc(2 * 1024 * 1024 + 10, 0x01);
    const bigRes = await authAgent
      .post('/api/animals')
      .field('name', 'Gigante')
      .field('species', 'DOG')
      .field('size', 'LARGE')
      .field('sex', 'MALE')
      .field('ageYears', '3')
      .field('entryDate', '2026-10-03')
      .attach('photo', bigBuffer, {
        filename: 'grande.jpg',
        contentType: 'image/jpeg',
      });
    expect(bigRes.status).toBe(413);
    expect(bigRes.body.error.code).toBe('PAYLOAD_TOO_LARGE');

    // PDF -> 415
    const pdfRes = await authAgent
      .post('/api/animals')
      .field('name', 'Documento')
      .field('species', 'CAT')
      .field('size', 'SMALL')
      .field('sex', 'FEMALE')
      .field('ageYears', '1')
      .field('entryDate', '2026-10-03')
      .attach('photo', Buffer.from('%PDF-1.4'), {
        filename: 'doc.pdf',
        contentType: 'application/pdf',
      });
    expect(pdfRes.status).toBe(415);
    expect(pdfRes.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');

    const countAfter = await prisma.animal.count();
    expect(countAfter).toBe(countBefore);
  });

  it('T-CAD-05: status=ADOPTED enviado no corpo é ignorado e animal nasce AVAILABLE', async () => {
    const res = await authAgent
      .post('/api/animals')
      .field('name', 'Rex')
      .field('species', 'DOG')
      .field('size', 'LARGE')
      .field('sex', 'MALE')
      .field('ageYears', '4')
      .field('entryDate', '2026-10-04')
      .field('status', 'ADOPTED');

    expect(res.status).toBe(201);
    expect(res.body.animal.status).toBe('AVAILABLE');
  });

  it('T-CAD-06: cadastro sem login retorna 401', async () => {
    const res = await request(testApp)
      .post('/api/animals')
      .field('name', 'SemLogin')
      .field('species', 'DOG')
      .field('size', 'SMALL')
      .field('sex', 'MALE')
      .field('ageYears', '1')
      .field('entryDate', '2026-10-04');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });
});
