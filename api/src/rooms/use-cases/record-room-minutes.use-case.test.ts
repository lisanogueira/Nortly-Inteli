import { addRoom, roomsKit } from '../../../test/rooms-setup';

const minute = 60_000;

async function setup(startsInMinutes = -30) {
  const kit = roomsKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  await addRoom(kit, 'live', 'bia', startsInMinutes);
  await kit.joinRoom.execute('ana', 'live');
  return kit;
}

function activities(kit: Awaited<ReturnType<typeof setup>>) {
  return kit.studyActivities.activities.filter((activity) => activity.kind === 'room');
}

it('does not count fourteen minutes', async () => {
  const kit = await setup();
  kit.clock.advance(14 * minute);
  await expect(kit.recordMinutes.execute('ana', 'live')).resolves.toEqual({
    streakCounted: false,
    streakDays: 0,
  });
  expect(activities(kit)).toHaveLength(0);
});

it('counts fifteen minutes once', async () => {
  const kit = await setup();
  kit.clock.advance(15 * minute);
  await expect(kit.recordMinutes.execute('ana', 'live')).resolves.toEqual({
    streakCounted: true,
    streakDays: 1,
  });
  expect(activities(kit)).toHaveLength(1);
  expect(activities(kit)[0]).toMatchObject({ activeSeconds: 900 });
  kit.clock.advance(5 * minute);
  await expect(kit.recordMinutes.execute('ana', 'live')).resolves.toMatchObject({
    streakCounted: true,
  });
  expect(activities(kit)).toHaveLength(1);
});

it('zeroes the clock when the person leaves and returns', async () => {
  const kit = await setup();
  kit.clock.advance(16 * minute);
  await kit.leaveRoom.execute('ana', 'live');
  kit.clock.advance(minute);
  await kit.joinRoom.execute('ana', 'live');
  kit.clock.advance(13 * minute);
  await expect(kit.recordMinutes.execute('ana', 'live')).resolves.toMatchObject({
    streakCounted: false,
  });
});

it('counts only until the room ends', async () => {
  const kit = roomsKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  await addRoom(kit, 'live', 'bia', -110);
  kit.clock.advance(0);
  await kit.joinRoom.execute('ana', 'live');
  kit.clock.advance(15 * minute);
  await expect(kit.recordMinutes.execute('ana', 'live')).resolves.toMatchObject({
    streakCounted: false,
  });
});

it('requires being in the room', async () => {
  const kit = await setup();
  await kit.leaveRoom.execute('ana', 'live');
  await expect(kit.recordMinutes.execute('ana', 'live')).rejects.toMatchObject({
    code: 'not_in_room',
  });
  await expect(kit.recordMinutes.execute('ana', 'ghost')).rejects.toMatchObject({
    code: 'not_in_room',
  });
});
