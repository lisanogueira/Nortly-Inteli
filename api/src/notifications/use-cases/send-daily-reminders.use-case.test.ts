import { FakeReminderAudienceRepository } from '../../../test/fakes/reminder-audience-repository';
import { notificationsKit } from '../../../test/notifications-setup';
import { SendDailyRemindersUseCase } from './send-daily-reminders.use-case';

const at = new Date('2026-10-21T22:35:00Z');

function setup() {
  const kit = notificationsKit();
  const audience = new FakeReminderAudienceRepository();
  const useCase = new SendDailyRemindersUseCase(kit.database, audience, kit.notifier);
  return { ...kit, audience, useCase };
}

it('notifies every due recipient with the daily dedupe key', async () => {
  const kit = setup();
  kit.audience.due = ['ana', 'bia'];
  const notify = vi.spyOn(kit.notifier, 'notify');
  await expect(kit.useCase.execute(at)).resolves.toBe(2);
  expect(notify).toHaveBeenCalledTimes(2);
  expect(notify).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({
      dedupeKey: 'daily-reminder:2026-10-21',
      kind: 'stage',
      preference: 'dailyReminder',
      title: 'Hora de estudar',
    }),
  );
  expect(kit.sender.sent).toHaveLength(2);
});

it('does not store twice for the same day', async () => {
  const kit = setup();
  kit.audience.due = ['ana'];
  await kit.useCase.execute(at);
  await expect(kit.useCase.execute(at)).resolves.toBe(0);
  expect(kit.notifications.rows).toHaveLength(1);
});

it('keeps notifying the next recipients when one fails', async () => {
  const kit = setup();
  kit.audience.due = ['ana', 'bia'];
  vi.spyOn(kit.notifier, 'notify').mockRejectedValueOnce(new Error('boom'));
  await expect(kit.useCase.execute(at)).resolves.toBe(1);
  expect(kit.sender.sent).toHaveLength(1);
});
