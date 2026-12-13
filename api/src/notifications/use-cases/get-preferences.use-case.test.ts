import { notificationsKit } from '../../../test/notifications-setup';
import { GetPreferencesUseCase } from './get-preferences.use-case';

it('returns the defaults with the fixed rules', async () => {
  const { database, preferences } = notificationsKit();
  await expect(new GetPreferencesUseCase(database, preferences).execute('u1')).resolves.toEqual({
    dailyReminder: true,
    streakAtRisk: true,
    communityReplies: true,
    studyRooms: true,
    mentors: false,
    reminderTime: '19:30',
    streakRiskTime: '21:30',
    maxPerDay: 2,
  });
});
