import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { onboardedAgent } from '../../test/trail';
import { DatabaseService } from '../database/database.service';
import type { Tx } from '../database/tx';
import { stageDetailsSchema } from '../trail/dtos/trail.dto';
import { Partners } from './partners';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

function run<T>(work: (tx: Tx, partners: Partners) => Promise<T>): Promise<T> {
  return testApp.app.get(DatabaseService).transaction((tx) => work(tx, testApp.app.get(Partners)));
}

function setActive(partnerId: string, active: boolean, expectedVersion: number) {
  return run((tx, partners) =>
    partners.update(tx, partnerId, { active, expectedVersion }, new Date()),
  );
}

it('hides a paused partner material from the stage without deleting the row', async () => {
  const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev', name: 'Ana' });
  const partner = await run((tx, partners) =>
    partners.create(tx, { name: 'Alura', url: 'https://alura.com.br' }, new Date()),
  );
  await run((tx) =>
    tx.material.update({ where: { id: 'be-s1-m1' }, data: { partnerId: partner.id } }),
  );
  const materials = async () =>
    stageDetailsSchema.parse((await ana.agent.get('/stages/be-s1').expect(200)).body).materials;
  expect(await materials()).toHaveLength(1);
  await setActive(partner.id, false, 1);
  expect(await materials()).toHaveLength(0);
  expect(await run((tx) => tx.material.count({ where: { id: 'be-s1-m1' } }))).toBe(1);
  await setActive(partner.id, true, 2);
  expect(await materials()).toHaveLength(1);
});

it('keeps materials without a partner visible', async () => {
  const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev', name: 'Ana' });
  const stage = stageDetailsSchema.parse((await ana.agent.get('/stages/be-s1').expect(200)).body);
  expect(stage.materials).toHaveLength(1);
});
