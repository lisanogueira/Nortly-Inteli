import { definedPreferences, isValidTime } from './preferences';

it('accepts 24h times and rejects the rest', () => {
  expect(isValidTime('07:15')).toBe(true);
  expect(isValidTime('23:59')).toBe(true);
  expect(isValidTime('25:00')).toBe(false);
  expect(isValidTime('7:15')).toBe(false);
  expect(isValidTime('19:60')).toBe(false);
});

it('drops undefined entries from a patch', () => {
  expect(definedPreferences({ mentors: true, dailyReminder: undefined })).toEqual({
    mentors: true,
  });
  expect(definedPreferences({ reminderTime: '08:00' })).toEqual({ reminderTime: '08:00' });
});
