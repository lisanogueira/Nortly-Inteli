import { NestFactory } from '@nestjs/core';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import pino from 'pino';
import { configureApp, createFastifyAdapter } from './app-setup';
import { AppModule } from './app.module';
import { ENV, type Env } from './config/env';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, createFastifyAdapter(), {
    bufferLogs: true,
  });
  const env = app.get<Env>(ENV);
  await configureApp(app, env);
  app.enableShutdownHooks();
  await app.listen(env.PORT, '0.0.0.0');
}

function describe(error: unknown): string {
  return error instanceof Error ? (error.stack ?? error.message) : String(error);
}

function reportFatal(error: unknown): void {
  try {
    pino().fatal({ err: error }, 'API failed to start');
  } catch {
    process.stderr.write(`API failed to start: ${describe(error)}\n`);
  }
}

bootstrap().catch((error: unknown) => {
  reportFatal(error);
  process.exit(1);
});
