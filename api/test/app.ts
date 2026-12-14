import type { ModuleMetadata } from '@nestjs/common';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import supertest from 'supertest';
import { configureApp, createFastifyAdapter } from '../src/app-setup';
import { AppModule } from '../src/app.module';
import { ENV, type Env } from '../src/config/env';
import { GITHUB_FETCHER, type GithubFetcher } from '../src/profile/interfaces/github-fetcher';
import { minioEnv } from './minio';
import { createTestDatabase } from './postgres';

const offlineGithub: GithubFetcher = (url) => {
  const login = url.split('/').pop() ?? 'octo';
  return Promise.resolve(new Response(JSON.stringify({ login }), { status: 200 }));
};

export interface TestProviderOverride {
  provide: symbol | string;
  useValue: unknown;
}

export interface TestAppOptions {
  env?: Partial<Record<string, string>>;
  imports?: NonNullable<ModuleMetadata['imports']>;
  overrides?: TestProviderOverride[];
}

export interface TestApp {
  app: NestFastifyApplication;
  databaseUrl: string;
  request: () => supertest.Agent;
  close: () => Promise<void>;
}

const testEnv: Record<string, string> = {
  NODE_ENV: 'test',
  JWT_SECRET: 'test-secret-that-is-at-least-32-chars',
  AUTH_COOKIE_SECURE: 'false',
  LOG_LEVEL: 'silent',
  JOBS_ENABLED: 'false',
  RATE_LIMIT_ENABLED: 'false',
  ADMIN_MFA_ENCRYPTION_KEY: '0123456789abcdef'.repeat(4),
};

function definedEntries(source: Partial<Record<string, string>>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(source).filter((entry): entry is [string, string] => entry[1] !== undefined),
  );
}

export async function createTestApp(options: TestAppOptions = {}): Promise<TestApp> {
  const database = await createTestDatabase();
  const previousEnv = process.env;
  process.env = {
    ...previousEnv,
    ...testEnv,
    ...minioEnv(),
    DATABASE_URL: database.url,
    ...definedEntries(options.env ?? {}),
  };
  let app: NestFastifyApplication | undefined;
  const close = async (): Promise<void> => {
    try {
      await app?.close();
    } finally {
      process.env = previousEnv;
      await database.drop();
    }
  };
  try {
    const builder = Test.createTestingModule({
      imports: [AppModule, ...(options.imports ?? [])],
    });
    builder.overrideProvider(GITHUB_FETCHER).useValue(offlineGithub);
    for (const override of options.overrides ?? []) {
      builder.overrideProvider(override.provide).useValue(override.useValue);
    }
    const moduleRef = await builder.compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(createFastifyAdapter());
    await configureApp(app, app.get<Env>(ENV));
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    const started = app;
    return {
      app: started,
      databaseUrl: database.url,
      request: () => supertest.agent(started.getHttpServer()),
      close,
    };
  } catch (error) {
    await close();
    throw error;
  }
}
