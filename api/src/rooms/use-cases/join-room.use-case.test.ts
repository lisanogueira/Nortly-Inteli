import { addRoom, roomsKit } from '../../../test/rooms-setup';

async function setup() {
  const kit = roomsKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  await addRoom(kit, 'live', 'bia', -10);
  return kit;
}

it('joins a live room and records the visit', async () => {
  const kit = await setup();
  const room = await kit.joinRoom.execute('ana', 'live');
  expect(room.session).toEqual({ joinedAt: kit.clock.now().toISOString(), streakCounted: false });
  expect(room.participants.map((p) => p.id)).toEqual(['ana']);
  expect(await kit.presences.hasVisited(null, 'ana')).toBe(true);
});

it('keeps the first join time when joining again', async () => {
  const kit = await setup();
  const first = await kit.joinRoom.execute('ana', 'live');
  kit.clock.advance(5 * 60_000);
  const second = await kit.joinRoom.execute('ana', 'live');
  expect(second.session?.joinedAt).toBe(first.session?.joinedAt);
});

it('refuses a scheduled room', async () => {
  const kit = await setup();
  await addRoom(kit, 'soon', 'bia', 30);
  await expect(kit.joinRoom.execute('ana', 'soon')).rejects.toMatchObject({
    code: 'room_not_started',
  });
});

it('answers gone for a cancelled room', async () => {
  const kit = await setup();
  await kit.rooms.cancel(null, 'live', kit.clock.now());
  await expect(kit.joinRoom.execute('ana', 'live')).rejects.toMatchObject({
    status: 410,
    code: 'room_cancelled',
  });
});

it('refuses a full room but lets everybody already inside stay', async () => {
  const kit = await setup();
  for (let index = 0; index < 8; index += 1) {
    const id = `p${String(index)}`;
    kit.addPerson(id, id);
    await kit.joinRoom.execute(id, 'live');
  }
  await expect(kit.joinRoom.execute('ana', 'live')).rejects.toMatchObject({ code: 'room_full' });
  await expect(kit.joinRoom.execute('p0', 'live')).resolves.toMatchObject({ id: 'live' });
});

it('moves the person out of the previous room', async () => {
  const kit = await setup();
  await addRoom(kit, 'other', 'bia', -5);
  await kit.joinRoom.execute('ana', 'live');
  await kit.joinRoom.execute('ana', 'other');
  const first = await kit.getRoom.execute('bia', 'live');
  const second = await kit.getRoom.execute('bia', 'other');
  expect(first.participants).toEqual([]);
  expect(second.participants.map((p) => p.id)).toEqual(['ana']);
});

it('answers not found for rooms the person cannot see', async () => {
  const kit = await setup();
  await expect(kit.joinRoom.execute('ana', 'ghost')).rejects.toMatchObject({
    code: 'room_not_found',
  });
  await kit.blockPerson.execute('ana', { userId: 'bia' });
  await expect(kit.joinRoom.execute('ana', 'live')).rejects.toMatchObject({
    code: 'room_not_found',
  });
});
