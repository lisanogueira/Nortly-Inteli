import { newId } from '../src/common/ids';
import { DatabaseService } from '../src/database/database.service';
import type { TestApp } from './app';

export async function grantXp(
  testApp: TestApp,
  userId: string,
  xp: number,
  occurredAt: Date,
): Promise<void> {
  await testApp.app.get(DatabaseService).transaction((tx) =>
    tx.xpEvent.create({
      data: {
        id: newId(),
        userId,
        kind: 'task',
        sourceId: newId(),
        title: 'Tarefa',
        detail: 'Tarefa · quiz 3 de 3',
        xp,
        occurredAt,
      },
    }),
  );
}
