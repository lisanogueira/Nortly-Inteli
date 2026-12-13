import { roomsKit } from '../../../test/rooms-setup';

async function setup() {
  const kit = roomsKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  const now = kit.clock.now();
  await kit.rooms.create(null, {
    id: 'r1',
    name: 'Sala',
    careerId: 'eixo-prova',
    creatorId: 'ana',
    startsAt: new Date(now.getTime() - 10 * 60_000),
    focusMinutes: 25,
    capacity: 8,
    cancelledAt: null,
    createdAt: now,
  });
  await kit.presences.enter(null, { userId: 'bia', roomId: 'r1', joinedAt: now });
  return kit;
}

it('cancels the room and empties it', async () => {
  const kit = await setup();
  await expect(kit.cancelRoom.execute('ana', 'r1')).resolves.toEqual({ ok: true });
  expect(kit.rooms.rooms[0]?.cancelledAt).toEqual(kit.clock.now());
  expect(kit.presences.presences.size).toBe(0);
});

it('is idempotent for the creator', async () => {
  const kit = await setup();
  await kit.cancelRoom.execute('ana', 'r1');
  await expect(kit.cancelRoom.execute('ana', 'r1')).resolves.toEqual({ ok: true });
});

it('only lets the creator cancel', async () => {
  const kit = await setup();
  await expect(kit.cancelRoom.execute('bia', 'r1')).rejects.toMatchObject({
    code: 'not_creator',
  });
  expect(kit.rooms.rooms[0]?.cancelledAt).toBeNull();
});

it('answers not found for a missing room', async () => {
  const kit = await setup();
  await expect(kit.cancelRoom.execute('ana', 'ghost')).rejects.toMatchObject({
    code: 'room_not_found',
  });
});
