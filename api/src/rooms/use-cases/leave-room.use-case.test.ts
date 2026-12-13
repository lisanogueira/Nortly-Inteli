import { addRoom, roomsKit } from '../../../test/rooms-setup';

it('removes the presence and always answers ok', async () => {
  const kit = roomsKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  await addRoom(kit, 'live', 'bia', -10);
  await kit.joinRoom.execute('ana', 'live');
  await expect(kit.leaveRoom.execute('ana', 'live')).resolves.toEqual({ ok: true });
  expect(kit.presences.presences.size).toBe(0);
  await expect(kit.leaveRoom.execute('ana', 'live')).resolves.toEqual({ ok: true });
  await expect(kit.leaveRoom.execute('ana', 'ghost')).resolves.toEqual({ ok: true });
});

it('keeps the room visit after leaving', async () => {
  const kit = roomsKit();
  kit.addPerson('ana', 'Ana');
  await addRoom(kit, 'live', 'ana', -10);
  await kit.joinRoom.execute('ana', 'live');
  await kit.leaveRoom.execute('ana', 'live');
  expect(await kit.presences.hasVisited(null, 'ana')).toBe(true);
});
