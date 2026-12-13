import { newId } from '../src/common/ids';
import { DatabaseService } from '../src/database/database.service';
import type { TestApp } from './app';

export function minutesAgo(minutes: number): Date {
  return new Date(Date.now() - minutes * 60_000);
}

export function range(length: number): number[] {
  return Array.from({ length }, (_, index) => index);
}

export interface RoomInput {
  creatorId: string;
  startsAt: Date;
  careerId?: string;
  name?: string;
  focusMinutes?: 25 | 50;
}

export async function insertRoom(testApp: TestApp, input: RoomInput): Promise<string> {
  const id = newId();
  await testApp.app.get(DatabaseService).transaction((tx) =>
    tx.studyRoom.create({
      data: {
        id,
        name: input.name ?? 'Sala de teste',
        careerId: input.careerId ?? 'eixo-prova',
        creatorId: input.creatorId,
        startsAt: input.startsAt,
        focusMinutes: input.focusMinutes ?? 25,
        capacity: 8,
        createdAt: new Date(),
      },
    }),
  );
  return id;
}

export async function backdatePresence(
  testApp: TestApp,
  userId: string,
  minutes: number,
): Promise<void> {
  await testApp.app
    .get(DatabaseService)
    .transaction((tx) =>
      tx.roomPresence.update({ where: { userId }, data: { joinedAt: minutesAgo(minutes) } }),
    );
}

export function countPresences(testApp: TestApp, roomId: string): Promise<number> {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.roomPresence.count({ where: { roomId } }));
}

export function countActivities(
  testApp: TestApp,
  userId: string,
  kind: 'task' | 'timer' | 'room',
): Promise<number> {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.studyActivity.count({ where: { userId, kind } }));
}
