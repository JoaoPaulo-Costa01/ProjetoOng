import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import type { NextFunction, Request, Response } from 'express';
import app from '../app';
import prisma from '../config/database';
import { errorHandler } from '../middleware/error-handler';

const QUALITY_EMAIL = 'qualidade.teste@exemplo.com';
const QUALITY_PASSWORD = 'senhaQualidade123';

describe('Qualidade e segurança (PRD 08)', () => {
  beforeAll(async () => {
    const passwordHash = await bcrypt.hash(QUALITY_PASSWORD, 10);
    await prisma.user.upsert({
      where: { email: QUALITY_EMAIL },
      update: { name: 'Voluntária Qualidade', passwordHash },
      create: {
        name: 'Voluntária Qualidade',
        email: QUALITY_EMAIL,
        passwordHash,
        role: 'VOLUNTEER',
      },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('T-QUA-01: erro inesperado retorna 500 genérico sem stack trace', () => {
    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };
    const next = vi.fn() as NextFunction;

    errorHandler(
      new Error('detalhe interno não deve ir para a resposta'),
      {} as Request,
      response as unknown as Response,
      next
    );

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Erro interno do servidor',
      },
    });
    expect(JSON.stringify(response.json.mock.calls[0][0])).not.toContain('stack');
    expect(next).not.toHaveBeenCalled();
  });

  it('T-QUA-02: log de requisição inclui método/rota/status/duração sem credenciais', async () => {
    const log = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const password = QUALITY_PASSWORD;

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: QUALITY_EMAIL, password });

    expect(response.status).toBe(200);
    const entries = log.mock.calls.map((args) => args.join(' ')).join('\n');
    expect(entries).toContain('POST /api/auth/login 200');
    expect(entries).toMatch(/\d+ms/);
    expect(entries).not.toContain(password);
    expect(entries).not.toContain(QUALITY_EMAIL);
  });

  it('T-QUA-03: CORS não libera origem não permitida', async () => {
    const denied = await request(app)
      .get('/api/health')
      .set('Origin', 'https://origem-nao-permitida.example');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();

    const allowed = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    expect(allowed.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173'
    );
  });
});
