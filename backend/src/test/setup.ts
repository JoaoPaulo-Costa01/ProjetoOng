import { beforeAll, afterAll } from 'vitest';
import { execSync } from 'child_process';
import path from 'path';

// Use a separate test database
process.env.DATABASE_URL = 'file:./test.db';
process.env.JWT_SECRET = 'test-secret-com-pelo-menos-16-caracteres';
process.env.NODE_ENV = 'test';
process.env.PORT = '3333';
process.env.CORS_ORIGIN = 'http://localhost:5173';

beforeAll(() => {
  // Run migrations on the test database
  execSync('npx prisma migrate deploy', {
    cwd: path.resolve(__dirname, '../..'),
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
  });
});

afterAll(async () => {
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient({
    datasources: { db: { url: 'file:./test.db' } },
  });
  await prisma.$disconnect();
});
