import { createTestApp, type TestApp } from '../../test/app';
import { seedTestCatalog } from '../../test/catalog';
import { insertRoom, minutesAgo } from '../../test/rooms';
import { setPrivacy } from '../../test/social';
import { onboardedAgent } from '../../test/trail';
import {
  remindResultSchema,
  roomDetailSchema,
  roomListSchema,
  roomSummarySchema,
} from './dtos/room.dto';

let testApp: TestApp;

beforeEach(async () => {
  testApp = await createTestApp();
  await seedTestCatalog(testApp);
});

afterEach(async () => {
  await testApp.close();
});

const roomBody = {
  name: 'Sala da noite',
  careerId: 'eixo-prova',
  day: 'tomorrow',
  time: '19:30',
  focusMinutes: 25,
};

async function people() {
  const ana = await onboardedAgent(testApp, { name: 'Ana' });
  const bia = await onboardedAgent(testApp, { email: 'bia@nortly.dev', name: 'Bia' });
  return { ana, bia };
}

it('shows a live room that started ten minutes ago', async () => {
  const { ana, bia } = await people();
  const id = await insertRoom(testApp, { creatorId: bia.user.id, startsAt: minutesAgo(10) });
  const { rooms } = roomListSchema.parse(
    (await ana.agent.get('/community/rooms').expect(200)).body,
  );
  expect(rooms).toHaveLength(1);
  expect(rooms[0]).toMatchObject({ id, status: 'live', slot: 'now', studyingCount: 0 });
});

it('drops a room whose live window is over', async () => {
  const { ana, bia } = await people();
  const id = await insertRoom(testApp, { creatorId: bia.user.id, startsAt: minutesAgo(121) });
  const { rooms } = roomListSchema.parse(
    (await ana.agent.get('/community/rooms').expect(200)).body,
  );
  expect(rooms).toEqual([]);
  const res = await ana.agent.get(`/community/rooms/${id}`).expect(404);
  expect(res.body).toMatchObject({ code: 'room_not_found' });
});

it('creates a room that another person sees with the creator name', async () => {
  const { ana, bia } = await people();
  await setPrivacy(ana.agent, { showAvatar: false, showCareer: false });
  const created = roomSummarySchema.parse(
    (await ana.agent.post('/community/rooms').send(roomBody).expect(201)).body,
  );
  expect(created).toMatchObject({
    day: 'tomorrow',
    slot: 'tomorrow',
    time: '19h30',
    status: 'scheduled',
    reminded: true,
    interestedCount: 1,
    capacity: 8,
  });
  const detail = roomDetailSchema.parse(
    (await bia.agent.get(`/community/rooms/${created.id}`).expect(200)).body,
  );
  expect(detail).toMatchObject({ creatorName: 'Ana', isCreator: false, reminded: false });
  expect(detail.interested).toEqual([{ id: ana.user.id, name: 'Ana' }]);
});

it('validates the room form', async () => {
  const { ana } = await people();
  for (const patch of [
    { time: '7:30' },
    { careerId: 'simulado-adaptativo' },
    { name: 'ab' },
    { focusMinutes: 30 },
    { day: 'yesterday' },
  ]) {
    const res = await ana.agent
      .post('/community/rooms')
      .send({ ...roomBody, ...patch })
      .expect(422);
    expect(res.body).toMatchObject({ code: 'invalid_room' });
  }
});

it('hides the room of a blocked creator', async () => {
  const { ana, bia } = await people();
  const id = await insertRoom(testApp, { creatorId: bia.user.id, startsAt: minutesAgo(10) });
  await ana.agent.post('/community/blocks').send({ userId: bia.user.id }).expect(201);
  const { rooms } = roomListSchema.parse(
    (await ana.agent.get('/community/rooms').expect(200)).body,
  );
  expect(rooms).toEqual([]);
  await ana.agent.get(`/community/rooms/${id}`).expect(404);
  const other = roomListSchema.parse((await bia.agent.get('/community/rooms').expect(200)).body);
  expect(other.rooms).toHaveLength(1);
});

it('hides a reported room only for the reporter', async () => {
  const { ana, bia } = await people();
  const id = await insertRoom(testApp, { creatorId: bia.user.id, startsAt: minutesAgo(10) });
  await ana.agent
    .post('/community/reports')
    .send({ targetType: 'room', targetId: id, reason: 'spam' })
    .expect(201);
  const mine = roomListSchema.parse((await ana.agent.get('/community/rooms').expect(200)).body);
  expect(mine.rooms).toEqual([]);
  const theirs = roomListSchema.parse((await bia.agent.get('/community/rooms').expect(200)).body);
  expect(theirs.rooms).toHaveLength(1);
});

it('cancels a room only for its creator', async () => {
  const { ana, bia } = await people();
  const created = roomSummarySchema.parse(
    (await ana.agent.post('/community/rooms').send(roomBody).expect(201)).body,
  );
  const denied = await bia.agent.post(`/community/rooms/${created.id}/cancel`).expect(403);
  expect(denied.body).toMatchObject({ code: 'not_creator' });
  await ana.agent.post(`/community/rooms/${created.id}/cancel`).expect(200);
  await ana.agent.post(`/community/rooms/${created.id}/cancel`).expect(200);
  const detail = roomDetailSchema.parse(
    (await bia.agent.get(`/community/rooms/${created.id}`).expect(200)).body,
  );
  expect(detail.status).toBe('cancelled');
  const { rooms } = roomListSchema.parse(
    (await bia.agent.get('/community/rooms').expect(200)).body,
  );
  expect(rooms).toEqual([]);
  const gone = await bia.agent.post(`/community/rooms/${created.id}/remind`).expect(410);
  expect(gone.body).toMatchObject({ code: 'room_cancelled' });
});

it('toggles the reminder', async () => {
  const { ana, bia } = await people();
  const created = roomSummarySchema.parse(
    (await ana.agent.post('/community/rooms').send(roomBody).expect(201)).body,
  );
  const on = remindResultSchema.parse(
    (await bia.agent.post(`/community/rooms/${created.id}/remind`).expect(200)).body,
  );
  expect(on.reminded).toBe(true);
  const detail = roomDetailSchema.parse(
    (await ana.agent.get(`/community/rooms/${created.id}`).expect(200)).body,
  );
  expect(detail.interested.map((person) => person.name)).toEqual(['Ana', 'Bia']);
  const off = remindResultSchema.parse(
    (await bia.agent.post(`/community/rooms/${created.id}/remind`).expect(200)).body,
  );
  expect(off.reminded).toBe(false);
});

it('requires a session', async () => {
  await testApp.request().get('/community/rooms').expect(401);
});
