export const maxActivities = 3;
export const firstYear = 2024;
export const lastYear = 2026;

export const activityFields = ['title', 'period', 'role', 'did', 'result', 'proof'] as const;
export type ActivityField = (typeof activityFields)[number];

export type Activity = Record<ActivityField, string> & { id: string };

export const longFields: readonly ActivityField[] = ['did', 'result'];

export type CheckId = 'complete' | 'number' | 'period' | 'proof';

export function emptyActivity(id: string): Activity {
  return { id, title: '', period: '', role: '', did: '', result: '', proof: '' };
}

function yearsIn(text: string): number[] {
  return [...text.matchAll(/\b(19|20)\d{2}\b/g)].map((match) => Number(match[0]));
}

export function checksFor(activity: Activity): Record<CheckId, boolean> {
  const years = yearsIn(activity.period);
  return {
    complete: activityFields.every((field) => activity[field].trim().length > 0),
    number: /\d/.test(activity.result),
    period: years.length > 0 && years.some((year) => year >= firstYear && year <= lastYear),
    proof: activity.proof.trim().length >= 4,
  };
}
