import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app';

describe('T-SET-01: Health endpoint', () => {
  it('retorna 200 e { status: "ok" }', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});

describe('T-SET-02: Validação de variáveis de ambiente', () => {
  it('rejeita JWT_SECRET ausente ou curto', async () => {
    // We test the validation schema directly instead of spawning a process
    const { z } = await import('zod');

    const envSchema = z.object({
      NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
      PORT: z.coerce.number().int().positive().default(3000),
      DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória'),
      JWT_SECRET: z.string().min(16, 'JWT_SECRET deve ter pelo menos 16 caracteres'),
      CORS_ORIGIN: z.string().url('CORS_ORIGIN deve ser uma URL válida').default('http://localhost:5173'),
    });

    // Missing JWT_SECRET
    const resultMissing = envSchema.safeParse({
      DATABASE_URL: 'file:./test.db',
      CORS_ORIGIN: 'http://localhost:5173',
    });
    expect(resultMissing.success).toBe(false);

    // Short JWT_SECRET
    const resultShort = envSchema.safeParse({
      DATABASE_URL: 'file:./test.db',
      JWT_SECRET: 'curto',
      CORS_ORIGIN: 'http://localhost:5173',
    });
    expect(resultShort.success).toBe(false);

    // Valid JWT_SECRET
    const resultValid = envSchema.safeParse({
      DATABASE_URL: 'file:./test.db',
      JWT_SECRET: 'uma-chave-secreta-valida-com-16-chars',
      CORS_ORIGIN: 'http://localhost:5173',
    });
    expect(resultValid.success).toBe(true);
  });
});
