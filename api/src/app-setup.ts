import fastifyCookie from '@fastify/cookie';
import fastifyCors from '@fastify/cors';
import fastifyMultipart from '@fastify/multipart';
import fastifyRateLimit from '@fastify/rate-limit';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Logger, PinoLogger } from 'nestjs-pino';
import { RateLimitedError } from './common/app-error';
import { HttpExceptionFilter } from './common/http-exception.filter';
import { newId } from './common/ids';
import type { Env } from './config/env';
import { productRules } from './config/product-rules';

const trustedProxyHops = 1;

function trustOnlyNearestProxy(_address: string, hop: number): boolean {
  return hop < trustedProxyHops;
}

export function createFastifyAdapter(): FastifyAdapter {
  return new FastifyAdapter({
    requestIdHeader: 'x-request-id',
    genReqId: () => newId(),
    trustProxy: trustOnlyNearestProxy,
  });
}

export async function configureApp(app: NestFastifyApplication, env: Env): Promise<void> {
  app.useLogger(app.get(Logger));
  await app.register(fastifyCookie);
  await app.register(fastifyCors, {
    origin: env.CORS_ORIGIN.length > 0 ? env.CORS_ORIGIN : false,
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'],
  });
  await app.register(fastifyMultipart, {
    limits: {
      fileSize: productRules.aiResumeMaxBytes,
      files: 2,
      fields: 5,
      fieldSize: productRules.aiTextMaxChars,
    },
    throwFileSizeLimit: true,
  });
  if (env.RATE_LIMIT_ENABLED) {
    await app.register(fastifyRateLimit, {
      global: false,
      errorResponseBuilder: () => new RateLimitedError(),
    });
  }
  const logger = await app.resolve(PinoLogger);
  logger.setContext(HttpExceptionFilter.name);
  app.useGlobalFilters(new HttpExceptionFilter(logger));
}
