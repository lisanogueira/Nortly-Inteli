import { execFileSync } from 'node:child_process';
import { escapeIdentifier } from 'pg';
import type { TestProject } from 'vitest/node';
import { startMinio } from './minio';
import { databaseUrl, runAdminQuery, startPostgres, templateDatabase } from './postgres';

declare module 'vitest' {
  export interface ProvidedContext {
    TEST_POSTGRES_URL: string;
    TEST_S3_ENDPOINT: string;
  }
}

async function prepareTemplate(serverUrl: string): Promise<void> {
  await runAdminQuery(serverUrl, `create database ${escapeIdentifier(templateDatabase)}`);
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: databaseUrl(serverUrl, templateDatabase) },
    stdio: 'pipe',
  });
}

export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  const postgres = await startPostgres();
  const minio = await startMinio().catch(async (error: unknown) => {
    await postgres.stop();
    throw error;
  });
  const stopAll = async (): Promise<void> => {
    await Promise.all([postgres.stop(), minio.stop()]);
  };
  try {
    await prepareTemplate(postgres.url);
  } catch (error) {
    await stopAll();
    throw error;
  }
  project.provide('TEST_POSTGRES_URL', postgres.url);
  project.provide('TEST_S3_ENDPOINT', minio.endpoint);
  return stopAll;
}
