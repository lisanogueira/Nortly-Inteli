import { notificationsKit } from '../../../test/notifications-setup';
import { ListNotificationsUseCase } from './list-notifications.use-case';
import { MarkNotificationReadUseCase } from './mark-notification-read.use-case';

async function setup() {
  const kit = notificationsKit();
  await kit.notifications.insertIfAbsent(null, {
    id: 'n1',
    userId: 'u1',
    actorId: null,
    kind: 'room',
    title: 'T',
    body: 'B',
    dedupeKey: 'k',
    createdAt: kit.clock.now(),
  });
  return {
    ...kit,
    mark: new MarkNotificationReadUseCase(kit.database, kit.clock, kit.notifications),
    list: new ListNotificationsUseCase(kit.database, kit.notifications),
  };
}

it('marks the notification as read and stays read', async () => {
  const { mark, list } = await setup();
  const center = await mark.execute('u1', 'n1');
  expect(center.items[0]?.read).toBe(true);
  expect((await mark.execute('u1', 'n1')).items[0]?.read).toBe(true);
  expect((await list.execute('u1')).items[0]?.read).toBe(true);
});

it('answers not found for somebody else notification', async () => {
  const { mark } = await setup();
  await expect(mark.execute('u2', 'n1')).rejects.toMatchObject({ code: 'not_found' });
});
