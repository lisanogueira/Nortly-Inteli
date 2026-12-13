import { roomsKit } from '../../../test/rooms-setup';

function setup() {
  const kit = roomsKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  const now = kit.clock.now();
  async function room(id: string, creatorId: string, startsInMinutes: number) {
    await kit.rooms.create(null, {
      id,
      name: id,
      careerId: 'eixo-prova',
      creatorId,
      startsAt: new Date(now.getTime() + startsInMinutes * 60_000),
      focusMinutes: 25,
      capacity: 8,
      cancelledAt: null,
      createdAt: now,
    });
  }
  return { kit, room };
}

it('lists live rooms first and then the scheduled ones by start', async () => {
  const { kit, room } = setup();
  await room('later', 'bia', 3 * 60);
  await room('soon', 'bia', 60);
  await room('live', 'bia', -10);
  const { rooms } = await kit.listRooms.execute('ana');
  expect(rooms.map((r) => r.id)).toEqual(['live', 'soon', 'later']);
  expect(rooms[0]).toMatchObject({ status: 'live', slot: 'now' });
});

it('drops rooms whose live window is over and cancelled ones', async () => {
  const { kit, room } = setup();
  await room('ended', 'bia', -121);
  await room('gone', 'bia', 60);
  await kit.rooms.cancel(null, 'gone', kit.clock.now());
  await expect(kit.listRooms.execute('ana')).resolves.toEqual({ rooms: [] });
});

it('hides rooms of blocked creators and rooms the viewer reported', async () => {
  const { kit, room } = setup();
  await room('bias', 'bia', 60);
  await room('anas', 'ana', 120);
  await kit.blockPerson.execute('ana', { userId: 'bia' });
  expect((await kit.listRooms.execute('ana')).rooms.map((r) => r.id)).toEqual(['anas']);
  kit.reports.targets.add('room:anas');
  await kit.reportContent.execute('ana', { targetType: 'room', targetId: 'anas', reason: 'spam' });
  expect((await kit.listRooms.execute('ana')).rooms).toEqual([]);
  expect((await kit.listRooms.execute('bia')).rooms.map((r) => r.id)).toEqual(['bias', 'anas']);
});

it('marks a room with no seats left as full for outsiders', async () => {
  const { kit, room } = setup();
  await room('crowded', 'bia', -5);
  for (let index = 0; index < 8; index += 1) {
    const id = `p${String(index)}`;
    kit.addPerson(id, id);
    await kit.presences.enter(null, { userId: id, roomId: 'crowded', joinedAt: kit.clock.now() });
  }
  const { rooms } = await kit.listRooms.execute('ana');
  expect(rooms[0]).toMatchObject({ status: 'full', studyingCount: 8, joined: false });
  const mine = await kit.listRooms.execute('p0');
  expect(mine.rooms[0]).toMatchObject({ status: 'live', joined: true });
});
