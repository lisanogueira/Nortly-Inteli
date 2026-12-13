import type { ReminderAudienceRepository } from '../../src/notifications/interfaces/reminder-audience.repository';

export class FakeReminderAudienceRepository implements ReminderAudienceRepository {
  due: string[] = [];
  atRisk: string[] = [];
  calls = 0;

  dailyReminderDue(): Promise<string[]> {
    this.calls += 1;
    return Promise.resolve([...this.due]);
  }

  streakAtRisk(): Promise<string[]> {
    this.calls += 1;
    return Promise.resolve([...this.atRisk]);
  }
}
