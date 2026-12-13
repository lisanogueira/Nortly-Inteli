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
    creatorId: 'bia',
    startsAt: new Date(now.getTime() + 60 * 60_000),
    focusMinutes: 25,
    capacity: 8,
    cancelledAt: null,
    createdAt: now,
  });
  return kit;
}

it('toggles the reminder on and off', async () => {
  const kit = await setup();
  await expect(kit.toggleReminder.execute('ana', 'r1')).resolves.toEqual({ reminded: true });
  await expect(kit.toggleReminder.execute('ana', 'r1')).resolves.toEqual({ reminded: false });
});

it('answers gone for a cancelled room', async () => {
  const kit = await setup();
  await kit.rooms.cancel(null, 'r1', kit.clock.now());
  await expect(kit.toggleReminder.execute('ana', 'r1')).rejects.toMatchObject({
    status: 410,
    code: 'room_cancelled',
  });
});

it('answers not found for a missing room', async () => {
  const kit = await setup();
  await expect(kit.toggleReminder.execute('ana', 'ghost')).rejects.toMatchObject({
    code: 'room_not_found',
  });
});
