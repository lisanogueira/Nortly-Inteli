import { createTestApp, type TestApp } from '../../test/app';
import { DatabaseService } from '../database/database.service';
import type { Tx } from '../database/tx';
import { publicConfigSchema } from './dtos/config.dto';
import { GlobalNotices } from './global-notices';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
});

afterEach(async () => {
  await testApp.close();
});

async function config() {
  const response = await testApp.request().get('/config').expect(200);
  return publicConfigSchema.parse(response.body);
}

function notices<T>(work: (tx: Tx, service: GlobalNotices) => Promise<T>) {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => work(tx, testApp.app.get(GlobalNotices)));
}

it('answers a null notice to anonymous visitors when nothing is published', async () => {
  expect(await config()).toEqual({ notice: null });
});

it('publishes without a deploy and retires the previous notice in the same transaction', async () => {
  const draft = (title: string) =>
    notices((tx, service) =>
      service.create(tx, { title, text: 'Texto do aviso', actorId: 'founder' }, new Date()),
    );
  const a = await draft('Primeiro');
  const b = await draft('Segundo');
  await notices((tx, service) => service.publish(tx, a.id, 1, new Date()));
  expect((await config()).notice?.title).toBe('Primeiro');
  await notices((tx, service) => service.publish(tx, b.id, 1, new Date()));
  expect((await config()).notice?.title).toBe('Segundo');
  const stored = await notices((tx) => tx.globalNotice.findMany({ orderBy: { createdAt: 'asc' } }));
  expect(stored.map((notice) => notice.status).sort()).toEqual(['published', 'retired']);
});

it('never exposes flags, drafts or team in the public configuration', async () => {
  await notices((tx, service) =>
    service.create(tx, { title: 'Rascunho', text: 'Texto do rascunho', actorId: 'f' }, new Date()),
  );
  const response = await testApp.request().get('/config').expect(200);
  expect(response.body).toEqual({ notice: null });
});
