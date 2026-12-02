import Database from 'better-sqlite3';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { initializeSqliteFromMigrations } from '../config/vercel-sqlite';

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

describe('SQLite Vercel initialization', () => {
  it('applies bundled migrations once and creates the application tables', () => {
    const temporaryDirectory = fs.mkdtempSync(
      path.join(os.tmpdir(), 'projeto-ong-vercel-')
    );
    temporaryDirectories.push(temporaryDirectory);
    const databasePath = path.join(temporaryDirectory, 'app.db');
    const migrationsDir = path.resolve(__dirname, '../../prisma/migrations');

    initializeSqliteFromMigrations(databasePath, migrationsDir);
    initializeSqliteFromMigrations(databasePath, migrationsDir);

    const database = new Database(databasePath);
    try {
      const tables = database
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('User', 'Animal', 'Movement')"
        )
        .all()
        .map((row: { name: string }) => row.name)
        .sort();

      expect(tables).toEqual(['Animal', 'Movement', 'User']);
    } finally {
      database.close();
    }
  });
});
