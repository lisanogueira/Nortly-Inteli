import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Client, escapeIdentifier } from 'pg';
import { inject } from 'vitest';
import { newId } from '../src/common/ids';
import { databaseUrl, runAdminQuery, type TestDatabase } from './postgres';

const migrationsDir = join(process.cwd(), 'prisma', 'migrations');

function migrationNames(): string[] {
  return readdirSync(migrationsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

export function migrationNamed(suffix: string): string {
  const name = migrationNames().find((candidate) => candidate.endsWith(`_${suffix}`));
  if (!name) throw new Error(`Migration ${suffix} not found`);
  return name;
}

export async function createEmptyDatabase(): Promise<TestDatabase> {
  const serverUrl = inject('TEST_POSTGRES_URL');
  const identifier = escapeIdentifier(`nortly_${newId()}`);
  await runAdminQuery(serverUrl, `create database ${identifier}`);
  return {
    url: databaseUrl(serverUrl, identifier.slice(1, -1)),
    drop: () => runAdminQuery(serverUrl, `drop database if exists ${identifier} with (force)`),
  };
}

export async function runSql(url: string, statements: string): Promise<void> {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query(statements);
  } finally {
    await client.end();
  }
}

export async function applyMigration(url: string, name: string): Promise<void> {
  await runSql(url, readFileSync(join(migrationsDir, name, 'migration.sql'), 'utf8'));
}

export async function migrateBefore(url: string, name: string): Promise<void> {
  for (const migration of migrationNames().filter((candidate) => candidate < name)) {
    await applyMigration(url, migration);
  }
}
