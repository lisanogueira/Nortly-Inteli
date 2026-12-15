import { Controller, Get, Module, Req } from '@nestjs/common';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import type { FastifyRequest } from 'fastify';
import { LoggerModule } from 'nestjs-pino';
import supertest from 'supertest';
import { configureApp, createFastifyAdapter } from './app-setup';
import { RateLimit } from './common/rate-limit.decorator';
import { parseEnv } from './config/env';

@Controller('probe')
class ProbeController {
  @RateLimit({ max: 2, timeWindow: 60_000 })
  @Get('limited')
  limited(): { ok: true } {
    return { ok: true };
  }

  @Get('ip')
  ip(@Req() request: FastifyRequest): { ip: string } {
    return { ip: request.ip };
  }

  @Get('free')
  free(): { ok: true } {
    return { ok: true };
  }
}

@Module({
  imports: [LoggerModule.forRoot({ pinoHttp: { level: 'silent' } })],
  controllers: [ProbeController],
})
class ProbeModule {}

const baseEnv = {
  DATABASE_URL: 'postgres://u:p@127.0.0.1:5432/nortly',
  JWT_SECRET: 'x'.repeat(32),
};

async function probeApp(
  rateLimitEnabled: boolean,
  trustedProxyHops = 1,
): Promise<NestFastifyApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [ProbeModule] }).compile();
  const app = moduleRef.createNestApplication<NestFastifyApplication>(
    createFastifyAdapter(trustedProxyHops),
  );
  const env = parseEnv({ ...baseEnv, RATE_LIMIT_ENABLED: String(rateLimitEnabled) });
  await configureApp(app, env);
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  return app;
}

it('answers 429 in the api error format once the route limit is spent', async () => {
  const app = await probeApp(true);
  try {
    const agent = supertest.agent(app.getHttpServer());
    await agent.get('/probe/limited').expect(200);
    await agent.get('/probe/limited').expect(200);
    const limited = await agent.get('/probe/limited').expect(429);
    expect(limited.body).toEqual({ code: 'rate_limited', message: 'Too many requests' });
    expect(limited.headers['retry-after']).toBeDefined();
    await agent.get('/probe/free').expect(200);
  } finally {
    await app.close();
  }
});

it('leaves routes unlimited when the rate limit is disabled', async () => {
  const app = await probeApp(false);
  try {
    const agent = supertest.agent(app.getHttpServer());
    for (let call = 0; call < 5; call += 1) await agent.get('/probe/limited').expect(200);
  } finally {
    await app.close();
  }
});

it('trusts only the last proxy hop for the client ip', async () => {
  const app = await probeApp(false);
  try {
    const res = await supertest
      .agent(app.getHttpServer())
      .get('/probe/ip')
      .set('X-Forwarded-For', '9.9.9.9, 203.0.113.7')
      .expect(200);
    expect(res.body).toEqual({ ip: '203.0.113.7' });
  } finally {
    await app.close();
  }
});

it('trusts two proxy hops and ignores a spoofed address further left', async () => {
  const app = await probeApp(false, 2);
  try {
    const res = await supertest
      .agent(app.getHttpServer())
      .get('/probe/ip')
      .set('X-Forwarded-For', '9.9.9.9, 203.0.113.7, 198.51.100.8')
      .expect(200);
    expect(res.body).toEqual({ ip: '203.0.113.7' });
  } finally {
    await app.close();
  }
});
