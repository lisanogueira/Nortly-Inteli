import { fakeDatabase } from '../../test/fakes/database';
import { FakeNotificationPreferencesRepository } from '../../test/fakes/notification-preferences-repository';
import { FakeNotificationRepository } from '../../test/fakes/notification-repository';
import { FakePushSender } from '../../test/fakes/push-sender';
import { Notifier, type NotificationInput } from './notifier';

class FakeLogger {
  readonly warnings: unknown[] = [];

  warn(entry: unknown): void {
    this.warnings.push(entry);
  }
}

function setup() {
  const notifications = new FakeNotificationRepository();
  const preferences = new FakeNotificationPreferencesRepository();
  const sender = new FakePushSender();
  const logger = new FakeLogger();
  const notifier = new Notifier(notifications, preferences, sender, logger);
  return { notifications, preferences, sender, logger, notifier, database: fakeDatabase() };
}

function input(overrides: Partial<NotificationInput> = {}): NotificationInput {
  return {
    userId: 'u1',
    kind: 'community',
    preference: 'communityReplies',
    title: 'Bia respondeu sua conversa',
    body: 'Oi',
    dedupeKey: 'reply:1',
    actorId: 'u2',
    at: new Date('2026-10-21T15:00:00Z'),
    ...overrides,
  };
}

it('stores nothing when the preference is off', async () => {
  const { notifier, preferences, notifications, database } = setup();
  await preferences.save(null, 'u1', { communityReplies: false });
  const message = await database.transaction((tx) => notifier.notify(tx, input()));
  expect(message).toBeNull();
  expect(notifications.rows).toHaveLength(0);
});

it('stores the same dedupe key once', async () => {
  const { notifier, notifications, database } = setup();
  await database.transaction((tx) => notifier.notify(tx, input()));
  const second = await database.transaction((tx) => notifier.notify(tx, input()));
  expect(second).toBeNull();
  expect(notifications.rows).toHaveLength(1);
});

it('stores notifications without a preference gate', async () => {
  const { notifier, notifications, database } = setup();
  const message = await database.transaction((tx) =>
    notifier.notify(tx, input({ preference: null })),
  );
  expect(message).toMatchObject({ userId: 'u1', kind: 'community' });
  expect(notifications.rows).toHaveLength(1);
});

it('pushes at most twice a day and still stores the third', async () => {
  const { notifier, notifications, database } = setup();
  const messages = [];
  for (const key of ['a', 'b', 'c']) {
    messages.push(
      await database.transaction((tx) => notifier.notify(tx, input({ dedupeKey: key }))),
    );
  }
  expect(messages.map((message) => message !== null)).toEqual([true, true, false]);
  expect(notifications.rows).toHaveLength(3);
  expect(notifications.rows.map((row) => row.pushedAt !== null)).toEqual([true, true, false]);
});

it('counts the push quota by Sao Paulo day', async () => {
  const { notifier, database } = setup();
  const lateNight = new Date('2026-10-22T02:30:00Z');
  for (const key of ['a', 'b']) {
    await database.transaction((tx) =>
      notifier.notify(tx, input({ dedupeKey: key, at: lateNight })),
    );
  }
  const nextDay = await database.transaction((tx) =>
    notifier.notify(tx, input({ dedupeKey: 'c', at: new Date('2026-10-22T03:01:00Z') })),
  );
  expect(nextDay).not.toBeNull();
});

it('swallows push failures and logs a warning', async () => {
  const { notifier, sender, logger } = setup();
  sender.failing = true;
  await expect(
    notifier.deliver({ userId: 'u1', kind: 'community', title: 't', body: 'b' }),
  ).resolves.toBeUndefined();
  expect(logger.warnings).toEqual([{ event: 'push_failed', userId: 'u1', kind: 'community' }]);
});

it('ignores a null delivery', async () => {
  const { notifier, sender } = setup();
  await notifier.deliver(null);
  expect(sender.sent).toHaveLength(0);
});

it('counts unread notifications and forgets an actor', async () => {
  const { notifier, notifications, database } = setup();
  await database.transaction((tx) => notifier.notify(tx, input()));
  expect(await database.transaction((tx) => notifier.unreadCount(tx, 'u1'))).toBe(1);
  await database.transaction((tx) => notifier.forgetActor(tx, 'u2'));
  expect(notifications.rows).toHaveLength(0);
});

it('locks the push quota between the insert and the count', async () => {
  const { notifier, notifications, database } = setup();
  await database.transaction((tx) => notifier.notify(tx, input()));
  expect(notifications.calls).toEqual([
    'insertIfAbsent',
    'lockPushQuota',
    'countPushedBetween',
    'markPushed',
  ]);
});

it('stores a mentorship notice that no preference can mute', async () => {
  const { notifier, notifications, preferences, database } = setup();
  await preferences.save(null, 'u1', { mentors: false, communityReplies: false });
  const message = await database.transaction((tx) =>
    notifier.notify(
      tx,
      input({
        kind: 'mentorship',
        preference: null,
        actorId: null,
        dedupeKey: 'mentorship-decision:d1',
      }),
    ),
  );
  expect(notifications.rows).toEqual([
    expect.objectContaining({ kind: 'mentorship', actorId: null }),
  ]);
  expect(message).toMatchObject({ kind: 'mentorship' });
});
