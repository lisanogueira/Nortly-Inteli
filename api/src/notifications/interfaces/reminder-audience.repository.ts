import type { Tx } from '../../database/tx';

export interface ReminderWindow {
  day: string;
  from: string;
  to: string;
}

export interface ReminderAudienceRepository {
  dailyReminderDue(tx: Tx, window: ReminderWindow): Promise<string[]>;
  streakAtRisk(tx: Tx, today: string, yesterday: string): Promise<string[]>;
}

export const REMINDER_AUDIENCE_REPOSITORY = Symbol('REMINDER_AUDIENCE_REPOSITORY');
