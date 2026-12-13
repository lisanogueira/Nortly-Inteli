import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { Client, escapeIdentifier } from 'pg';
import { inject } from 'vitest';
import { newId } from '../src/common/ids';

export const templateDatabase = 'nortly_template';

export interface StartedPostgres {
  url: string;
  stop: () => Promise<void>;
}

export interface TestDatabase {
  url: string;
  drop: () => Promise<void>;
}

export async function startPostgres(): Promise<StartedPostgres> {
  const container = await new PostgreSqlContainer('postgres:17-alpine').start();
  return {
    url: container.getConnectionUri(),
    stop: async () => {
      await container.stop();
    },
  };
}

export function databaseUrl(serverUrl: string, database: string): string {
  const url = new URL(serverUrl);
  url.pathname = `/${database}`;
  return url.toString();
}

export async function runAdminQuery(serverUrl: string, statement: string): Promise<void> {
  const client = new Client({ connectionString: serverUrl });
  await client.connect();
  try {
    await client.query(statement);
  } finally {
    await client.end();
  }
}

export async function createTestDatabase(): Promise<TestDatabase> {
  const serverUrl = inject('TEST_POSTGRES_URL');
  const database = `nortly_${newId()}`;
  const identifier = escapeIdentifier(database);
  await runAdminQuery(
    serverUrl,
    `create database ${identifier} template ${escapeIdentifier(templateDatabase)}`,
  );
  return {
    url: databaseUrl(serverUrl, database),
    drop: () => runAdminQuery(serverUrl, `drop database if exists ${identifier} with (force)`),
  };
}
