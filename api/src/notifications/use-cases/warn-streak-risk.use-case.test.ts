import { FakeReminderAudienceRepository } from '../../../test/fakes/reminder-audience-repository';
import { notificationsKit } from '../../../test/notifications-setup';
import { WarnStreakRiskUseCase } from './warn-streak-risk.use-case';

function setup() {
  const kit = notificationsKit();
  const audience = new FakeReminderAudienceRepository();
  audience.atRisk = ['ana'];
  const useCase = new WarnStreakRiskUseCase(kit.database, audience, kit.notifier);
  return { ...kit, audience, useCase };
}

it('does nothing outside the risk window without querying', async () => {
  const kit = setup();
  await expect(kit.useCase.execute(new Date('2026-10-22T00:50:00Z'))).resolves.toBe(0);
  expect(kit.audience.calls).toBe(0);
});

it('warns users at risk inside the window', async () => {
  const kit = setup();
  await expect(kit.useCase.execute(new Date('2026-10-22T00:31:00Z'))).resolves.toBe(1);
  expect(kit.notifications.rows[0]).toMatchObject({
    userId: 'ana',
    kind: 'streak',
    dedupeKey: 'streak-risk:2026-10-21',
  });
});

it('keeps warning the next users when one fails', async () => {
  const kit = setup();
  kit.audience.atRisk = ['ana', 'bia'];
  vi.spyOn(kit.notifier, 'notify').mockRejectedValueOnce(new Error('boom'));
  await expect(kit.useCase.execute(new Date('2026-10-22T00:31:00Z'))).resolves.toBe(1);
  expect(kit.sender.sent).toHaveLength(1);
});
