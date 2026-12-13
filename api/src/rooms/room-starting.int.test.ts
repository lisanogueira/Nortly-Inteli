import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { insertRoom } from '../../test/rooms';
import { onboardedAgent } from '../../test/trail';
import { DatabaseService } from '../database/database.service';
import { notificationCenterSchema } from '../notifications/dtos/notifications.dto';
import { NotifyStartingRoomsUseCase } from './use-cases/notify-starting-rooms.use-case';

let testApp: TestApp;
const now = new Date();

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

function inMinutes(minutes: number): Date {
  return new Date(now.getTime() + minutes * 60_000);
}

async function items(agent: Awaited<ReturnType<typeof onboardedAgent>>['agent']) {
  return notificationCenterSchema.parse((await agent.get('/notifications').expect(200)).body).items;
}

async function setup(startsInMinutes: number) {
  const ana = await onboardedAgent(testApp, { name: 'Ana' });
  const bia = await onboardedAgent(testApp, { name: 'Bia' });
  const roomId = await insertRoom(testApp, {
    creatorId: ana.user.id,
    startsAt: inMinutes(startsInMinutes),
  });
  await ana.agent.post(`/community/rooms/${roomId}/remind`).expect(200);
  await bia.agent.post(`/community/rooms/${roomId}/remind`).expect(200);
  return { ana, bia, roomId };
}

function run(): Promise<number> {
  return testApp.app.get(NotifyStartingRoomsUseCase).execute(now);
}

it('notifies everyone who asked for a reminder, creator included, once', async () => {
  const { ana, bia } = await setup(10);
  await run();
  expect((await items(ana.agent))[0]).toMatchObject({ kind: 'room' });
  expect((await items(bia.agent))[0]).toMatchObject({ kind: 'room' });
  await run();
  expect(await items(ana.agent)).toHaveLength(1);
  expect(await items(bia.agent)).toHaveLength(1);
});

it('ignores rooms starting later than the lead window', async () => {
  const { bia } = await setup(20);
  await run();
  expect(await items(bia.agent)).toHaveLength(0);
});

it('ignores cancelled rooms', async () => {
  const { ana, bia, roomId } = await setup(10);
  await testApp.app
    .get(DatabaseService)
    .transaction((tx) =>
      tx.studyRoom.update({ where: { id: roomId }, data: { cancelledAt: now } }),
    );
  await run();
  expect(await items(bia.agent)).toHaveLength(0);
  expect(await items(ana.agent)).toHaveLength(0);
});

it('skips people who blocked the creator', async () => {
  const { ana, bia } = await setup(10);
  await bia.agent.post('/community/blocks').send({ userId: ana.user.id }).expect(201);
  await run();
  expect(await items(bia.agent)).toHaveLength(0);
  expect(await items(ana.agent)).toHaveLength(1);
});

it('respects the studyRooms preference', async () => {
  const { bia } = await setup(10);
  await bia.agent.patch('/notifications/preferences').send({ studyRooms: false }).expect(200);
  await run();
  expect(await items(bia.agent)).toHaveLength(0);
});
