import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import {
  backdatePresence,
  countActivities,
  countPresences,
  insertRoom,
  minutesAgo,
  range,
} from '../../test/rooms';
import { onboardedAgent } from '../../test/trail';
import type { UserRecord } from '../auth';
import { DatabaseService } from '../database/database.service';
import { progressOverviewSchema } from '../progress/dtos/progress.dto';
import { roomDetailSchema, studyMinutesResultSchema } from './dtos/room.dto';

let testApp: TestApp;
let creator: UserRecord;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
  creator = (await onboardedAgent(testApp, { email: 'criador@nortly.dev', name: 'Criador' })).user;
});

afterEach(async () => {
  await testApp.close();
});

it('never lets a room go over capacity', async () => {
  const roomId = await insertRoom(testApp, { creatorId: creator.id, startsAt: minutesAgo(5) });
  const agents = await Promise.all(
    range(9).map((i) => onboardedAgent(testApp, { email: `p${String(i)}@nortly.dev` })),
  );
  const statuses = await Promise.all(
    agents.map(({ agent }) => agent.post(`/community/rooms/${roomId}/join`).then((r) => r.status)),
  );
  expect(statuses.filter((s) => s === 200)).toHaveLength(8);
  expect(statuses.filter((s) => s === 409)).toHaveLength(1);
  expect(await countPresences(testApp, roomId)).toBe(8);
});

it('answers room_full to the person left outside', async () => {
  const roomId = await insertRoom(testApp, { creatorId: creator.id, startsAt: minutesAgo(5) });
  for (const index of range(8)) {
    const { agent } = await onboardedAgent(testApp, { email: `q${String(index)}@nortly.dev` });
    await agent.post(`/community/rooms/${roomId}/join`).expect(200);
  }
  const { agent } = await onboardedAgent(testApp, { email: 'extra@nortly.dev' });
  const res = await agent.post(`/community/rooms/${roomId}/join`).expect(409);
  expect(res.body).toMatchObject({ code: 'room_full' });
});

it('counts the streak once after fifteen real minutes', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  const roomId = await insertRoom(testApp, { creatorId: creator.id, startsAt: minutesAgo(30) });
  await agent.post(`/community/rooms/${roomId}/join`).expect(200);
  await backdatePresence(testApp, user.id, 14);
  expect(
    studyMinutesResultSchema.parse(
      (await agent.post(`/community/rooms/${roomId}/study-minutes`).expect(200)).body,
    ),
  ).toEqual({ streakCounted: false, streakDays: 0 });
  await backdatePresence(testApp, user.id, 15);
  const results = await Promise.all(
    [1, 2].map(() => agent.post(`/community/rooms/${roomId}/study-minutes`)),
  );
  expect(results.map((r) => studyMinutesResultSchema.parse(r.body).streakCounted)).toEqual([
    true,
    true,
  ]);
  expect(await countActivities(testApp, user.id, 'room')).toBe(1);
  expect(
    progressOverviewSchema.parse((await agent.get('/progress').expect(200)).body).streak.current,
  ).toBe(1);
});

it('zeroes the minutes when the person leaves and returns', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  const roomId = await insertRoom(testApp, { creatorId: creator.id, startsAt: minutesAgo(40) });
  await agent.post(`/community/rooms/${roomId}/join`).expect(200);
  await backdatePresence(testApp, user.id, 20);
  await agent.post(`/community/rooms/${roomId}/leave`).expect(200);
  await agent.post(`/community/rooms/${roomId}/join`).expect(200);
  const result = studyMinutesResultSchema.parse(
    (await agent.post(`/community/rooms/${roomId}/study-minutes`).expect(200)).body,
  );
  expect(result.streakCounted).toBe(false);
});

it('counts only until the room ends', async () => {
  const { agent, user } = await onboardedAgent(testApp);
  const roomId = await insertRoom(testApp, { creatorId: creator.id, startsAt: minutesAgo(30) });
  await agent.post(`/community/rooms/${roomId}/join`).expect(200);
  await backdatePresence(testApp, user.id, 20);
  await testApp.app
    .get(DatabaseService)
    .transaction((tx) =>
      tx.studyRoom.update({ where: { id: roomId }, data: { startsAt: minutesAgo(130) } }),
    );
  const result = studyMinutesResultSchema.parse(
    (await agent.post(`/community/rooms/${roomId}/study-minutes`).expect(200)).body,
  );
  expect(result.streakCounted).toBe(false);
  expect(await countActivities(testApp, user.id, 'room')).toBe(0);
});

it('refuses a scheduled room and minutes from outside the room', async () => {
  const { agent } = await onboardedAgent(testApp);
  const soon = await insertRoom(testApp, {
    creatorId: creator.id,
    startsAt: new Date(Date.now() + 30 * 60_000),
  });
  const notStarted = await agent.post(`/community/rooms/${soon}/join`).expect(409);
  expect(notStarted.body).toMatchObject({ code: 'room_not_started' });
  const live = await insertRoom(testApp, { creatorId: creator.id, startsAt: minutesAgo(10) });
  await agent.post(`/community/rooms/${live}/join`).expect(200);
  await agent.post(`/community/rooms/${live}/leave`).expect(200);
  const outside = await agent.post(`/community/rooms/${live}/study-minutes`).expect(409);
  expect(outside.body).toMatchObject({ code: 'not_in_room' });
});

it('shows the session, hides blocked participants and moves people between rooms', async () => {
  const ana = await onboardedAgent(testApp, { email: 'ana@nortly.dev', name: 'Ana' });
  const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
  const first = await insertRoom(testApp, { creatorId: creator.id, startsAt: minutesAgo(10) });
  const second = await insertRoom(testApp, { creatorId: creator.id, startsAt: minutesAgo(5) });
  await ana.agent.post(`/community/rooms/${first}/join`).expect(200);
  await bia.agent.post(`/community/rooms/${first}/join`).expect(200);
  await ana.agent.post('/community/blocks').send({ userId: bia.user.id }).expect(201);
  const detail = roomDetailSchema.parse(
    (await ana.agent.get(`/community/rooms/${first}`).expect(200)).body,
  );
  expect(detail.participants.map((p) => [p.name, p.isMe])).toEqual([['Ana', true]]);
  expect(detail.session).toMatchObject({ streakCounted: false });
  await bia.agent.post(`/community/rooms/${second}/join`).expect(200);
  expect(await countPresences(testApp, first)).toBe(1);
  expect(await countPresences(testApp, second)).toBe(1);
});
