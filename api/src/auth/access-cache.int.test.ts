import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { cookieHeader } from '../../test/cookies';
import { seedPassword } from '../../test/session';
import { founderAgent } from '../../test/staff';
import { onboardedAgent } from '../../test/trail';
import { DatabaseService } from '../database/database.service';
import { AccessCache } from './access-cache';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

it('blocks the next request after a suspension from the admin', async () => {
  const founder = await founderAgent(testApp);
  const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev' });
  await ana.agent.get('/auth/me').expect(200);
  await founder
    .mutate('post', `/admin/users/${ana.user.id}/suspension`)
    .set('Idempotency-Key', 'suspension-key-01')
    .send({ days: 3, reason: 'Conteúdo ofensivo reiterado', version: 1 })
    .expect(200);
  const res = await ana.agent.get('/auth/me').expect(403);
  expect(res.body).toMatchObject({ code: 'account_suspended' });
});

it('blocks the old access token right after the account is deleted', async () => {
  const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev' });
  const login = await testApp
    .request()
    .post('/auth/login')
    .send({ email: ana.user.email, password: seedPassword })
    .expect(200);
  const cookie = cookieHeader(login);
  await testApp.request().get('/auth/me').set('Cookie', cookie).expect(200);
  await ana.agent.delete('/account').send({ confirmation: 'EXCLUIR' }).expect(200);
  await testApp.request().get('/auth/me').set('Cookie', cookie).expect(401);
});

it('serves the cached status until it is invalidated', async () => {
  const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev' });
  await ana.agent.get('/auth/me').expect(200);
  await testApp.app
    .get(DatabaseService)
    .transaction((tx) =>
      tx.user.update({ where: { id: ana.user.id }, data: { closedAt: new Date() } }),
    );
  await ana.agent.get('/auth/me').expect(200);
  testApp.app.get(AccessCache).invalidate(ana.user.id);
  await ana.agent.get('/auth/me').expect(401);
});
