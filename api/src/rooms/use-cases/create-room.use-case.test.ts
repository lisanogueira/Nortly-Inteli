import { newRoomInput, roomsKit } from '../../../test/rooms-setup';

function setup() {
  const kit = roomsKit();
  kit.clock.advance(6 * 60 * 60_000);
  kit.addPerson('ana', 'Ana');
  return kit;
}

it('creates a scheduled room for today and reminds the creator', async () => {
  const kit = setup();
  const room = await kit.createRoom.execute('ana', newRoomInput);
  expect(room).toMatchObject({
    name: 'Sala de estudo',
    careerId: 'eixo-prova',
    day: 'today',
    time: '19h30',
    slot: 'tonight',
    status: 'scheduled',
    focusMinutes: 25,
    capacity: 8,
    reminded: true,
    interestedCount: 1,
    studyingCount: 0,
    joined: false,
  });
  expect(kit.rooms.rooms[0]?.startsAt).toEqual(new Date('2026-10-21T22:30:00.000Z'));
});

it('creates a room for tomorrow', async () => {
  const kit = setup();
  const room = await kit.createRoom.execute('ana', { ...newRoomInput, day: 'tomorrow' });
  expect(room).toMatchObject({ day: 'tomorrow', slot: 'tomorrow' });
  expect(kit.rooms.rooms[0]?.startsAt).toEqual(new Date('2026-10-22T22:30:00.000Z'));
});

it('accepts a start that already passed while the room is still open', async () => {
  const kit = setup();
  const room = await kit.createRoom.execute('ana', { ...newRoomInput, time: '17:00' });
  expect(room).toMatchObject({ slot: 'now', status: 'live' });
});

it('rejects a start whose live window is over', async () => {
  const kit = setup();
  await expect(
    kit.createRoom.execute('ana', { ...newRoomInput, time: '15:00' }),
  ).rejects.toMatchObject({ code: 'invalid_room' });
});

it('rejects an unpublished career', async () => {
  const kit = setup();
  await expect(
    kit.createRoom.execute('ana', { ...newRoomInput, careerId: 'simulado-adaptativo' }),
  ).rejects.toMatchObject({ code: 'invalid_room' });
});

it('refuses a new room while the flag is off', async () => {
  const kit = setup();
  kit.flagRepository.disable('room_creation');
  await expect(kit.createRoom.execute('ana', newRoomInput)).rejects.toMatchObject({
    status: 403,
    code: 'feature_disabled',
    details: { feature: 'room_creation' },
  });
  expect(kit.rooms.rooms).toEqual([]);
});
