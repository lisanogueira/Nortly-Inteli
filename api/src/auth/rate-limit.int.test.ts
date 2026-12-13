import type supertest from 'supertest';
import { createTestApp, type TestApp } from '../../test/app';
import { createUser, signIn } from '../../test/session';
import { loginFailureLimit, rateLimits } from '../config/rate-limits';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp({ env: { RATE_LIMIT_ENABLED: 'true' } });
});

afterEach(async () => {
  await testApp.close();
});

async function repeat(times: number, call: () => supertest.Test, status: number): Promise<void> {
  for (let attempt = 0; attempt < times; attempt += 1) {
    await call().expect(status);
  }
}

function wrongLogin(forwardedFor?: string, email = 'ninguem@nortly.dev'): supertest.Test {
  const request = testApp.request().post('/auth/login');
  if (forwardedFor) request.set('X-Forwarded-For', forwardedFor);
  return request.send({ email, password: 'senha-errada' });
}

it('limits login to 10 per minute per client ip', async () => {
  await repeat(rateLimits.login.max, () => wrongLogin(), 401);
  const limited = await wrongLogin().expect(429);
  expect(limited.body).toStrictEqual({ code: 'rate_limited', message: 'Too many requests' });
  expect(limited.headers['retry-after']).toBeDefined();
});

it('keys the limit by the forwarded client ip', async () => {
  await repeat(rateLimits.login.max, () => wrongLogin('203.0.113.1', 'a@nortly.dev'), 401);
  await wrongLogin('203.0.113.1', 'a@nortly.dev').expect(429);
  await wrongLogin('203.0.113.2', 'b@nortly.dev').expect(401);
});

it('limits failed logins per email across client ips', async () => {
  for (let attempt = 0; attempt < loginFailureLimit.max; attempt += 1) {
    await wrongLogin(`203.0.113.${attempt + 10}`, 'alvo@nortly.dev').expect(401);
  }
  const limited = await wrongLogin('203.0.113.99', 'alvo@nortly.dev').expect(429);
  expect(limited.body).toStrictEqual({ code: 'rate_limited', message: 'Too many requests' });
  expect(limited.headers['retry-after']).toBeDefined();
});

it('limits password forgot to 5', async () => {
  const forgot = () =>
    testApp.request().post('/auth/password/forgot').send({ email: 'ninguem@nortly.dev' });
  await repeat(rateLimits.passwordForgot.max, forgot, 200);
  await forgot().expect(429);
});

it('limits register to 10', async () => {
  const register = () => testApp.request().post('/onboarding/register').send({});
  await repeat(rateLimits.register.max, register, 422);
  await register().expect(429);
});

it('limits avatar upload to 20', async () => {
  const user = await createUser(testApp);
  const agent = await signIn(testApp, user.email);
  const upload = () => agent.put('/profile/avatar').send({ image: 'x' });
  await repeat(rateLimits.avatarUpload.max, upload, 422);
  await upload().expect(429);
});

it('limits oauth callbacks to 30', async () => {
  const callback = () => testApp.request().get('/auth/oauth/google/callback');
  for (let attempt = 0; attempt < rateLimits.oauthCallback.max; attempt += 1) {
    expect((await callback()).status).not.toBe(429);
  }
  await callback().expect(429);
});

it('leaves other routes unlimited', async () => {
  await repeat(30, () => testApp.request().get('/health'), 200);
});
