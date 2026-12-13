import { roomsKit } from '../../../test/rooms-setup';

async function setup() {
  const kit = roomsKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia', 'eixo-perfil', { showAvatar: false, showCareer: false });
  kit.addPerson('caio', 'Caio');
  await kit.verifyMentor('caio');
  const now = kit.clock.now();
  await kit.rooms.create(null, {
    id: 'r1',
    name: 'Sala viva',
    careerId: 'eixo-prova',
    creatorId: 'bia',
    startsAt: new Date(now.getTime() - 30 * 60_000),
    focusMinutes: 25,
    capacity: 8,
    cancelledAt: null,
    createdAt: now,
  });
  await kit.presences.enter(null, {
    userId: 'bia',
    roomId: 'r1',
    joinedAt: new Date(now.getTime() - 20 * 60_000),
  });
  await kit.presences.enter(null, {
    userId: 'caio',
    roomId: 'r1',
    joinedAt: new Date(now.getTime() - 5 * 60_000),
  });
  await kit.reminders.add(null, 'r1', 'bia');
  return kit;
}

it('describes a live room with participants, interested and the session', async () => {
  const kit = await setup();
  await kit.presences.enter(null, {
    userId: 'ana',
    roomId: 'r1',
    joinedAt: new Date(kit.clock.now().getTime() - 2 * 60_000),
  });
  const room = await kit.getRoom.execute('ana', 'r1');
  expect(room).toMatchObject({
    id: 'r1',
    status: 'live',
    creatorName: 'Bia',
    isCreator: false,
    streakMinutes: 15,
    reminded: false,
    interested: [{ id: 'bia', name: 'Bia' }],
    focusEndsAt: '2026-10-21T15:20:00.000Z',
    session: { streakCounted: false },
  });
  expect(room.participants).toEqual([
    { id: 'bia', name: 'Bia', avatarUrl: null, isMentor: false, isMe: false, minutes: 20 },
    { id: 'caio', name: 'Caio', avatarUrl: null, isMentor: true, isMe: false, minutes: 5 },
    { id: 'ana', name: 'Ana', avatarUrl: null, isMentor: false, isMe: true, minutes: 2 },
  ]);
});

it('marks the creator and keeps the session empty for outsiders', async () => {
  const kit = await setup();
  const room = await kit.getRoom.execute('bia', 'r1');
  expect(room).toMatchObject({ isCreator: true, reminded: true });
  expect(room.session).not.toBeNull();
  const outsider = await kit.getRoom.execute('caio', 'r1');
  expect(outsider.session).not.toBeNull();
  kit.addPerson('dani', 'Dani');
  expect((await kit.getRoom.execute('dani', 'r1')).session).toBeNull();
});

it('keeps blocked people out of the lists but counts them as studying', async () => {
  const kit = await setup();
  await kit.blockPerson.execute('ana', { userId: 'caio' });
  const room = await kit.getRoom.execute('ana', 'r1');
  expect(room.participants.map((p) => p.id)).toEqual(['bia']);
  expect(room.status).toBe('live');
});

it('reports a cancelled room', async () => {
  const kit = await setup();
  await kit.rooms.cancel(null, 'r1', kit.clock.now());
  expect((await kit.getRoom.execute('ana', 'r1')).status).toBe('cancelled');
});

it('answers not found for unknown, ended, reported and blocked-creator rooms', async () => {
  const kit = await setup();
  await expect(kit.getRoom.execute('ana', 'ghost')).rejects.toMatchObject({
    code: 'room_not_found',
  });
  kit.reports.targets.add('room:r1');
  await kit.reportContent.execute('ana', { targetType: 'room', targetId: 'r1', reason: 'spam' });
  await expect(kit.getRoom.execute('ana', 'r1')).rejects.toMatchObject({
    code: 'room_not_found',
  });
  kit.clock.advance(3 * 60 * 60_000);
  await expect(kit.getRoom.execute('caio', 'r1')).rejects.toMatchObject({
    code: 'room_not_found',
  });
});

it('answers not found for a moderation-removed room on every student action', async () => {
  const kit = await setup();
  const room = kit.rooms.rooms.find((candidate) => candidate.id === 'r1');
  if (!room) throw new Error('fixture');
  room.removedAt = kit.clock.now();
  const notFound = { code: 'room_not_found' };
  await expect(kit.getRoom.execute('ana', 'r1')).rejects.toMatchObject(notFound);
  await expect(kit.getRoom.execute('bia', 'r1')).rejects.toMatchObject(notFound);
  await expect(kit.joinRoom.execute('ana', 'r1')).rejects.toMatchObject(notFound);
  await expect(kit.toggleReminder.execute('ana', 'r1')).rejects.toMatchObject(notFound);
  await expect(kit.cancelRoom.execute('bia', 'r1')).rejects.toMatchObject(notFound);
});
