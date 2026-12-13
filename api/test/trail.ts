import type supertest from 'supertest';
import type { UserRecord } from '../src/auth';
import { DatabaseService } from '../src/database/database.service';
import { Trails } from '../src/trail';
import type { TestApp } from './app';
import { createUser, signIn } from './session';

export interface OnboardedOptions {
  careerId?: string;
  email?: string;
  name?: string;
}

export async function onboardedAgent(
  testApp: TestApp,
  options: OnboardedOptions = {},
): Promise<{ agent: supertest.Agent; user: UserRecord }> {
  const user = await createUser(testApp, {
    ...(options.email === undefined ? {} : { email: options.email }),
    ...(options.name === undefined ? {} : { name: options.name }),
    onboardingCompletedAt: new Date(),
  });
  await testApp.app
    .get(DatabaseService)
    .transaction((tx) =>
      testApp.app.get(Trails).enroll(tx, user.id, options.careerId ?? 'eixo-prova', new Date()),
    );
  return { agent: await signIn(testApp, user.email), user };
}
