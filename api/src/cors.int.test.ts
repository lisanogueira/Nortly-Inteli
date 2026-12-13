import { createTestApp, type TestApp } from '../test/app';

const origin = 'https://app.nortly.test';

let testApp: TestApp;

afterEach(async () => {
  await testApp.close();
});

it.each(['PUT', 'PATCH', 'DELETE', 'POST', 'GET'])(
  'allows %s from the configured origin on preflight',
  async (method) => {
    testApp = await createTestApp({ env: { CORS_ORIGIN: origin } });
    const response = await testApp
      .request()
      .options('/profile/avatar')
      .set('Origin', origin)
      .set('Access-Control-Request-Method', method)
      .set('Access-Control-Request-Headers', 'content-type');
    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe(origin);
    expect(response.headers['access-control-allow-credentials']).toBe('true');
    expect(response.headers['access-control-allow-methods']).toContain(method);
  },
);

it('does not allow an origin that is not configured', async () => {
  testApp = await createTestApp({ env: { CORS_ORIGIN: origin } });
  const response = await testApp
    .request()
    .options('/profile/avatar')
    .set('Origin', 'https://evil.test')
    .set('Access-Control-Request-Method', 'PUT');
  expect(response.headers['access-control-allow-origin']).toBeUndefined();
});
