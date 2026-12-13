import type supertest from 'supertest';
import { AccessCache } from '../src/auth';
import { DatabaseService } from '../src/database/database.service';
import type { TestApp } from './app';

export async function markClosed(
  testApp: TestApp,
  userId: string,
  at: Date = new Date(),
): Promise<void> {
  await testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.user.update({ where: { id: userId }, data: { closedAt: at } }));
  testApp.app.get(AccessCache).invalidate(userId);
}

export async function setPrivacy(
  agent: supertest.Agent,
  patch: Partial<Record<string, boolean>>,
): Promise<void> {
  await agent.patch('/profile/privacy').send(patch).expect(200);
}
