import { addRoom, roomsKit } from '../../test/rooms-setup';

function setup() {
  const kit = roomsKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  kit.addPerson('caio', 'Caio');
  return kit;
}

function pick(kit: ReturnType<typeof setup>, viewerId: string, careerId: string | null) {
  return kit.database.transaction((tx) =>
    kit.facts.pickForSummary(tx, viewerId, careerId, kit.clock.now()),
  );
}

it('remembers a visit even after leaving the room', async () => {
  const kit = setup();
  await addRoom(kit, 'live', 'bia', -10);
  expect(await kit.database.transaction((tx) => kit.facts.hasJoined(tx, 'ana'))).toBe(false);
  await kit.joinRoom.execute('ana', 'live');
  await kit.leaveRoom.execute('ana', 'live');
  expect(await kit.database.transaction((tx) => kit.facts.hasJoined(tx, 'ana'))).toBe(true);
});

it('prefers the room the person is in', async () => {
  const kit = setup();
  await addRoom(kit, 'mine', 'bia', -10, { careerId: 'eixo-perfil' });
  await addRoom(kit, 'fit', 'bia', -20, { careerId: 'eixo-prova' });
  await kit.joinRoom.execute('ana', 'mine');
  expect(await pick(kit, 'ana', 'eixo-prova')).toMatchObject({ id: 'mine', participants: 1 });
});

it('prefers a room of the same career, then more people, then the earlier start', async () => {
  const kit = setup();
  await addRoom(kit, 'eixo-perfil', 'bia', -20, { careerId: 'eixo-perfil' });
  await addRoom(kit, 'back-a', 'bia', -20);
  await addRoom(kit, 'back-b', 'bia', -30);
  await kit.joinRoom.execute('caio', 'back-a');
  expect((await pick(kit, 'ana', 'eixo-prova'))?.id).toBe('back-a');
  await kit.leaveRoom.execute('caio', 'back-a');
  expect((await pick(kit, 'ana', 'eixo-prova'))?.id).toBe('back-b');
  expect((await pick(kit, 'ana', 'eixo-perfil'))?.id).toBe('eixo-perfil');
});

it('formats the time like the room list', async () => {
  const kit = setup();
  await addRoom(kit, 'live', 'bia', -30);
  expect((await pick(kit, 'ana', null))?.time).toBe('11h30');
});

it('never picks full rooms, scheduled rooms or rooms of blocked creators', async () => {
  const kit = setup();
  await addRoom(kit, 'full', 'bia', -10, { capacity: 1 });
  await kit.joinRoom.execute('bia', 'full');
  await addRoom(kit, 'soon', 'bia', 30);
  await addRoom(kit, 'caios', 'caio', -10);
  await kit.blockPerson.execute('ana', { userId: 'caio' });
  expect(await pick(kit, 'ana', null)).toBeNull();
});
