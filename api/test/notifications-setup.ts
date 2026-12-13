import { Notifier } from '../src/notifications/notifier';
import { FakeClock } from './fakes/clock';
import { fakeDatabase } from './fakes/database';
import { FakeNotificationPreferencesRepository } from './fakes/notification-preferences-repository';
import { FakeNotificationRepository } from './fakes/notification-repository';
import { FakePushSender } from './fakes/push-sender';

const silentLogger = { warn: (): void => undefined };

export function notificationsKit() {
  const notifications = new FakeNotificationRepository();
  const preferences = new FakeNotificationPreferencesRepository();
  const sender = new FakePushSender();
  const clock = new FakeClock(new Date('2026-10-21T15:00:00Z'));
  const database = fakeDatabase();
  const notifier = new Notifier(notifications, preferences, sender, silentLogger);
  return { notifications, preferences, sender, clock, database, notifier };
}
