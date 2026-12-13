export const preferenceKeys = [
  'dailyReminder',
  'streakAtRisk',
  'communityReplies',
  'studyRooms',
  'mentors',
] as const;

export type PreferenceKey = (typeof preferenceKeys)[number];

export interface PreferencesPatchInput extends Partial<Record<PreferenceKey, boolean | undefined>> {
  reminderTime?: string | undefined;
}

export interface DefinedPreferencesPatch extends Partial<Record<PreferenceKey, boolean>> {
  reminderTime?: string;
}

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidTime(value: string): boolean {
  return timePattern.test(value);
}

export function definedPreferences(patch: PreferencesPatchInput): DefinedPreferencesPatch {
  const defined: DefinedPreferencesPatch = {};
  for (const key of preferenceKeys) {
    const value = patch[key];
    if (value !== undefined) defined[key] = value;
  }
  if (patch.reminderTime !== undefined) defined.reminderTime = patch.reminderTime;
  return defined;
}
