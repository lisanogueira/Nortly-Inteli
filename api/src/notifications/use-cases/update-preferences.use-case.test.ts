import { notificationsKit } from '../../../test/notifications-setup';
import { UpdatePreferencesUseCase } from './update-preferences.use-case';

it('merges the patch and keeps the other values', async () => {
  const { database, preferences } = notificationsKit();
  const useCase = new UpdatePreferencesUseCase(database, preferences);
  const view = await useCase.execute('u1', { mentors: true, reminderTime: '07:15' });
  expect(view).toMatchObject({ mentors: true, reminderTime: '07:15', dailyReminder: true });
});

it('rejects an invalid reminder time without saving', async () => {
  const { database, preferences } = notificationsKit();
  const useCase = new UpdatePreferencesUseCase(database, preferences);
  await expect(useCase.execute('u1', { reminderTime: '25:00' })).rejects.toMatchObject({
    code: 'invalid_time',
  });
  expect(preferences.stored.size).toBe(0);
});
