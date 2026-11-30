import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import prisma from '../config/database';
import app, { createApp } from '../app';

const TEST_EMAIL = 'maria.auth@exemplo.com';
const TEST_PASSWORD = 'senhaSegura123';

describe('Autenticação (PRD 03 / CT01)', () => {
  beforeAll(async () => {
    const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);
    await prisma.user.upsert({
      where: { email: TEST_EMAIL },
      update: { name: 'Maria Voluntária', passwordHash },
      create: {
        name: 'Maria Voluntária',
        email: TEST_EMAIL,
        passwordHash,
        role: 'VOLUNTEER',
      },
    });
  });

  it('T-AUT-01: login válido retorna 200 e cookie HttpOnly (normalizando e-mail)', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: '  MARIA.AUTH@Exemplo.com  ', password: TEST_PASSWORD });

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({
      name: 'Maria Voluntária',
      email: TEST_EMAIL,
    });

    const setCookie = response.headers['set-cookie'];
    expect(setCookie).toBeDefined();
    const cookieHeader = Array.isArray(setCookie) ? setCookie.join(';') : String(setCookie);
    expect(cookieHeader).toContain('token=');
    expect(cookieHeader).toContain('HttpOnly');
    expect(cookieHeader).toContain('SameSite=Lax');
  });

  it('T-AUT-02: senha errada e e-mail inexistente retornam o mesmo status 401 e mesma mensagem', async () => {
    const wrongPasswordRes = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_EMAIL, password: 'senha-errada' });

    const unknownEmailRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'naoexiste@exemplo.com', password: 'qualquer-senha' });

    expect(wrongPasswordRes.status).toBe(401);
    expect(unknownEmailRes.status).toBe(401);
    expect(wrongPasswordRes.body).toEqual(unknownEmailRes.body);
    expect(wrongPasswordRes.body).toEqual({
      error: {
        code: 'INVALID_CREDENTIALS',
        message: 'E-mail ou senha incorretos',
      },
    });
  });

  it('T-AUT-03: rota protegida sem cookie retorna 401', async () => {
    const meRes = await request(app).get('/api/auth/me');
    expect(meRes.status).toBe(401);
    expect(meRes.body.error.code).toBe('UNAUTHENTICATED');

    const logoutRes = await request(app).post('/api/auth/logout');
    expect(logoutRes.status).toBe(401);
  });

  it('T-AUT-04: /me com cookie retorna 200 e após logout retorna 401', async () => {
    const agent = request.agent(app);

    const loginRes = await agent
      .post('/api/auth/login')
      .send({ email: TEST_EMAIL, password: TEST_PASSWORD });
    expect(loginRes.status).toBe(200);

    const meBeforeLogout = await agent.get('/api/auth/me');
    expect(meBeforeLogout.status).toBe(200);
    expect(meBeforeLogout.body.user.email).toBe(TEST_EMAIL);

    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(204);

    const meAfterLogout = await agent.get('/api/auth/me');
    expect(meAfterLogout.status).toBe(401);
  });

  it('T-AUT-05: respostas de login e me nunca incluem passwordHash', async () => {
    const agent = request.agent(app);

    const loginRes = await agent
      .post('/api/auth/login')
      .send({ email: TEST_EMAIL, password: TEST_PASSWORD });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user).not.toHaveProperty('passwordHash');
    expect(JSON.stringify(loginRes.body)).not.toContain('passwordHash');

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user).not.toHaveProperty('passwordHash');
    expect(JSON.stringify(meRes.body)).not.toContain('passwordHash');
  });

  it('T-AUT-06: limite de tentativas de login retorna 429 RATE_LIMITED', async () => {
    const limitedApp = createApp({
      loginRateLimit: { maxAttempts: 3, windowMs: 60_000 },
    });

    for (let i = 0; i < 3; i++) {
      const res = await request(limitedApp)
        .post('/api/auth/login')
        .send({ email: TEST_EMAIL, password: 'errada' });
      expect(res.status).toBe(401);
    }

    const blockedRes = await request(limitedApp)
      .post('/api/auth/login')
      .send({ email: TEST_EMAIL, password: TEST_PASSWORD });

    expect(blockedRes.status).toBe(429);
    expect(blockedRes.body.error.code).toBe('RATE_LIMITED');
  });
});
