import { addRoom, roomsKit } from '../../../test/rooms-setup';
import { NotifyStartingRoomsUseCase } from './notify-starting-rooms.use-case';

async function setup() {
  const kit = roomsKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  kit.addPerson('caio', 'Caio');
  await addRoom(kit, 'r1', 'ana', 10);
  await kit.reminders.add(null, 'r1', 'ana');
  await kit.reminders.add(null, 'r1', 'bia');
  await kit.reminders.add(null, 'r1', 'caio');
  const useCase = new NotifyStartingRoomsUseCase(
    kit.database,
    kit.rooms,
    kit.reminders,
    kit.moderation,
    kit.notifier,
  );
  return { ...kit, useCase };
}

it('notifies reminders except those who blocked the creator', async () => {
  const kit = await setup();
  await kit.blocks.insertIfAbsent(null, 'caio', 'ana', kit.clock.now());
  await expect(kit.useCase.execute(kit.clock.now())).resolves.toBe(2);
  const recipients = kit.notifications.notifications.rows.map((row) => row.userId).sort();
  expect(recipients).toEqual(['ana', 'bia']);
  expect(kit.notifications.notifications.rows[0]).toMatchObject({
    kind: 'room',
    actorId: 'ana',
    dedupeKey: 'room-starting:r1',
    title: 'Sala começando',
  });
});

it('ignores rooms outside the lead window', async () => {
  const kit = await setup();
  await expect(kit.useCase.execute(new Date(kit.clock.now().getTime() - 6 * 60_000))).resolves.toBe(
    0,
  );
});

it('keeps notifying the next reminders when one fails', async () => {
  const kit = await setup();
  vi.spyOn(kit.notifier, 'notify').mockRejectedValueOnce(new Error('boom'));
  await expect(kit.useCase.execute(kit.clock.now())).resolves.toBe(2);
});
