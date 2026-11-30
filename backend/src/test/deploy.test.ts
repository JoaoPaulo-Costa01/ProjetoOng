import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createApp } from '../app';

describe('T-DEP-01: Produção - front estático, fallback SPA e 404 JSON em /api', () => {
  let tmpDistDir: string;
  let prodApp: ReturnType<typeof createApp>;

  beforeAll(() => {
    tmpDistDir = fs.mkdtempSync(path.join(os.tmpdir(), 'projeto-ong-dist-'));
    fs.writeFileSync(
      path.join(tmpDistDir, 'index.html'),
      '<!DOCTYPE html><html><body><div id="root">App SPA</div></body></html>',
      'utf-8'
    );
    prodApp = createApp({
      isProduction: true,
      frontendDistPath: tmpDistDir,
    });
  });

  afterAll(() => {
    fs.rmSync(tmpDistDir, { recursive: true, force: true });
  });

  it('rota desconhecida fora de /api e /uploads devolve index.html', async () => {
    const response = await request(prodApp).get('/animals');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/text\/html/);
    expect(response.text).toContain('App SPA');
  });

  it('rota /api/inexistente devolve 404 em JSON', async () => {
    const response = await request(prodApp).get('/api/inexistente');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Rota não encontrada',
      },
    });
  });

  it('rota /uploads/inexistente não cai no fallback de index.html', async () => {
    const response = await request(prodApp).get('/uploads/inexistente.jpg');

    expect(response.status).toBe(401);
  });
});
