import { newId } from '../src/common/ids';
import { addDays, atDayTime, dayKey, startOfDay } from '../src/common/sao-paulo-time';
import { DatabaseService } from '../src/database/database.service';
import type { TestApp } from './app';

export async function insertStudyDay(testApp: TestApp, userId: string, day: string): Promise<void> {
  await testApp.app.get(DatabaseService).transaction((tx) =>
    tx.studyActivity.create({
      data: {
        id: newId(),
        userId,
        kind: 'task',
        day: new Date(`${day}T00:00:00.000Z`),
        occurredAt: atDayTime(day, '12:00'),
      },
    }),
  );
}

export function pushedToday(testApp: TestApp, userId: string): Promise<number> {
  const today = dayKey(new Date());
  return testApp.app.get(DatabaseService).transaction((tx) =>
    tx.notification.count({
      where: {
        userId,
        pushedAt: { gte: startOfDay(today), lt: startOfDay(addDays(today, 1)) },
      },
    }),
  );
}
