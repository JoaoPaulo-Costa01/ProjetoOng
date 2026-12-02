import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { env } from './env';
import { initializeSqliteFromMigrations } from './vercel-sqlite';

const isVercel = Boolean(process.env.VERCEL);
const vercelDatabasePath = '/tmp/projeto-ong.db';

function initializeVercelDatabase(): void {
  const migrationsDirCandidates = [
    path.resolve(process.cwd(), 'backend', 'prisma', 'migrations'),
    path.resolve(process.cwd(), 'prisma', 'migrations'),
  ];
  const migrationsDir = migrationsDirCandidates.find((candidate) =>
    fs.existsSync(candidate)
  );
  if (!migrationsDir) {
    throw new Error(
      `Diretório de migrations não encontrado: ${migrationsDirCandidates.join(', ')}`
    );
  }

  initializeSqliteFromMigrations(vercelDatabasePath, migrationsDir);
}

if (isVercel) {
  initializeVercelDatabase();
}

const adapter = new PrismaBetterSqlite3(
  { url: isVercel ? `file:${vercelDatabasePath}` : env.DATABASE_URL },
  { timestampFormat: 'unixepoch-ms' }
);
const prisma = new PrismaClient({ adapter });

let vercelUserInitialization: Promise<void> | undefined;

export function initializeVercelUser(): Promise<void> {
  if (!isVercel) return Promise.resolve();
  if (!vercelUserInitialization) {
    const {
      INITIAL_USER_NAME,
      INITIAL_USER_EMAIL,
      INITIAL_USER_PASSWORD,
    } = env;
    if (
      !INITIAL_USER_NAME ||
      !INITIAL_USER_EMAIL ||
      !INITIAL_USER_PASSWORD
    ) {
      return Promise.reject(
        new Error('Configure INITIAL_USER_NAME, INITIAL_USER_EMAIL e INITIAL_USER_PASSWORD.')
      );
    }

    vercelUserInitialization = bcrypt
      .hash(INITIAL_USER_PASSWORD, 10)
      .then(async (passwordHash) => {
        await prisma.user.upsert({
          where: { email: INITIAL_USER_EMAIL },
          update: {},
          create: {
            name: INITIAL_USER_NAME,
            email: INITIAL_USER_EMAIL,
            passwordHash,
          },
        });
      });
  }
  return vercelUserInitialization;
}

export default prisma;
