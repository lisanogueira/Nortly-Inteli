import { addRoom, roomsKit } from '../../test/rooms-setup';
import { RoomEraser } from './room-eraser';

async function setup() {
  const kit = roomsKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  await addRoom(kit, 'anas-live', 'ana', -10);
  await addRoom(kit, 'anas-soon', 'ana', 60);
  await addRoom(kit, 'anas-ended', 'ana', -200);
  await addRoom(kit, 'bias', 'bia', -10);
  await kit.joinRoom.execute('bia', 'anas-live');
  await kit.joinRoom.execute('ana', 'bias');
  await kit.reminders.add(null, 'anas-soon', 'bia');
  await kit.reminders.add(null, 'bias', 'ana');
  return { kit, eraser: new RoomEraser(kit.rooms, kit.presences, kit.reminders) };
}

it('cancels the open rooms of the member and empties them', async () => {
  const { kit, eraser } = await setup();
  await kit.database.transaction((tx) => eraser.eraseMember(tx, 'ana', kit.clock.now()));
  const byId = new Map(kit.rooms.rooms.map((room) => [room.id, room]));
  expect(byId.get('anas-live')?.cancelledAt).toEqual(kit.clock.now());
  expect(byId.get('anas-soon')?.cancelledAt).toEqual(kit.clock.now());
  expect(byId.get('anas-ended')?.cancelledAt).toBeNull();
  expect(byId.get('bias')?.cancelledAt).toBeNull();
  expect([...kit.presences.presences.keys()]).toEqual([]);
});

it('drops the presence and reminders of the member in other rooms', async () => {
  const { kit, eraser } = await setup();
  await kit.database.transaction((tx) => eraser.eraseMember(tx, 'ana', kit.clock.now()));
  expect(kit.reminders.reminders.filter((reminder) => reminder.userId === 'ana')).toEqual([]);
  expect(kit.presences.presences.has('ana')).toBe(false);
});
