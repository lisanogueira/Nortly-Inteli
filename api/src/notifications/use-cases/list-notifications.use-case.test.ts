import { notificationsKit } from '../../../test/notifications-setup';
import { ListNotificationsUseCase } from './list-notifications.use-case';

function row(id: string, createdAt: string) {
  return {
    id,
    userId: 'u1',
    actorId: null,
    kind: 'community' as const,
    title: `T${id}`,
    body: 'B',
    dedupeKey: id,
    createdAt: new Date(createdAt),
  };
}

it('lists the newest first and does not generate anything', async () => {
  const { database, notifications } = notificationsKit();
  await notifications.insertIfAbsent(null, row('a', '2026-10-20T10:00:00Z'));
  await notifications.insertIfAbsent(null, row('b', '2026-10-21T10:00:00Z'));
  const useCase = new ListNotificationsUseCase(database, notifications);
  const center = await useCase.execute('u1');
  expect(center.items.map((item) => item.id)).toEqual(['b', 'a']);
  expect(center.items[0]).toEqual({
    id: 'b',
    kind: 'community',
    title: 'Tb',
    body: 'B',
    createdAt: '2026-10-21T10:00:00.000Z',
    read: false,
  });
  expect((await useCase.execute('u1')).items).toHaveLength(2);
});

it('is empty for a new user', async () => {
  const { database, notifications } = notificationsKit();
  await expect(
    new ListNotificationsUseCase(database, notifications).execute('u1'),
  ).resolves.toEqual({ items: [] });
});
