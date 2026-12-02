import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

export function initializeSqliteFromMigrations(
  databasePath: string,
  migrationsDir: string
): void {
  if (!fs.existsSync(migrationsDir)) {
    throw new Error(`Diretório de migrations não encontrado: ${migrationsDir}`);
  }

  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  const database = new Database(databasePath);
  try {
    database.pragma('foreign_keys = ON');
    database.exec(`
      CREATE TABLE IF NOT EXISTS "_VercelMigrations" (
        "name" TEXT NOT NULL PRIMARY KEY
      )
    `);

    const migrations = fs
      .readdirSync(migrationsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    for (const name of migrations) {
      const migrationPath = path.join(migrationsDir, name, 'migration.sql');
      if (!fs.existsSync(migrationPath)) continue;
      const applied = database
        .prepare('SELECT 1 FROM "_VercelMigrations" WHERE "name" = ?')
        .get(name);
      if (applied) continue;

      const migrationSql = fs.readFileSync(migrationPath, 'utf8');
      database.transaction(() => {
        database.exec(migrationSql);
        database
          .prepare('INSERT INTO "_VercelMigrations" ("name") VALUES (?)')
          .run(name);
      }).immediate();
    }

    if (migrations.length === 0) {
      throw new Error('Nenhuma migration encontrada para inicializar o SQLite.');
    }
  } finally {
    database.close();
  }
}
