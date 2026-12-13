import { createTestApp, type TestApp } from '../../test/app';

let testApp: TestApp | undefined;

afterEach(async () => {
  await testApp?.close();
  testApp = undefined;
});

it('answers ok', async () => {
  testApp = await createTestApp();
  await testApp.request().get('/health').expect(200, { status: 'ok' });
});

it('formats unknown routes as api errors', async () => {
  testApp = await createTestApp();
  const res = await testApp.request().get('/nope').expect(404);
  expect(res.body).toMatchObject({ code: 'http_404' });
});

it('answers ready when the database responds', async () => {
  testApp = await createTestApp();
  await testApp.request().get('/health/ready').expect(200, { status: 'ready' });
});

it('answers 503 not_ready when the database is unreachable', async () => {
  testApp = await createTestApp({
    env: { DATABASE_URL: 'postgres://nobody:nobody@127.0.0.1:1/unreachable' },
  });
  const res = await testApp.request().get('/health/ready').expect(503);
  expect(res.body).toMatchObject({ code: 'not_ready' });
});

it('answers malformed JSON with a 4xx api error', async () => {
  testApp = await createTestApp();
  const res = await testApp
    .request()
    .post('/health')
    .set('Content-Type', 'application/json')
    .send('{"broken"');
  expect(res.status).toBeGreaterThanOrEqual(400);
  expect(res.status).toBeLessThan(500);
  expect(res.body).toMatchObject({ code: expect.stringMatching(/^http_4\d\d$/) as unknown });
});
