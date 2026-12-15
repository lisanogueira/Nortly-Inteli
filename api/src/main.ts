import { NestFactory } from '@nestjs/core';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import pino from 'pino';
import { configureApp, createFastifyAdapter } from './app-setup';
import { AppModule } from './app.module';
import { ENV, parseEnv, type Env } from './config/env';

async function bootstrap(): Promise<void> {
  const env = parseEnv(process.env);
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    createFastifyAdapter(env.TRUSTED_PROXY_HOPS),
    { bufferLogs: true },
  );
  await configureApp(app, app.get<Env>(ENV));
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
