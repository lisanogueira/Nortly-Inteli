import type supertest from 'supertest';
import { PASSWORD_HASHER, USER_REPOSITORY } from '../src/auth/index';
import type { PasswordHasher } from '../src/auth/interfaces/password-hasher';
import type { NewUser, UserRecord, UserRepository } from '../src/auth/interfaces/user.repository';
import { newId } from '../src/common/ids';
import { DatabaseService } from '../src/database/database.service';
import type { TestApp } from './app';

export const seedPassword = 'nortly123';

export type CreateUserOverrides = Partial<NewUser> & { password?: string };

export async function createUser(
  testApp: TestApp,
  overrides: CreateUserOverrides = {},
): Promise<UserRecord> {
  const nest = testApp.app;
  const { password = seedPassword, ...rest } = overrides;
  const id = rest.id ?? newId();
  const passwordChangedAt =
    rest.passwordChangedAt === undefined ? new Date() : rest.passwordChangedAt;
  const passwordHash =
    rest.passwordHash === undefined
      ? await nest.get<PasswordHasher>(PASSWORD_HASHER).hash(password)
      : rest.passwordHash;
  return nest.get(DatabaseService).transaction(async (tx) => {
    const user = await nest.get<UserRepository>(USER_REPOSITORY).create(tx, {
      name: 'Ana',
      provider: 'email',
      ...rest,
      id,
      email: rest.email ?? `${id}@nortly.dev`,
      passwordHash,
      passwordChangedAt: passwordHash ? passwordChangedAt : null,
    });
    await tx.profile.create({ data: { userId: user.id, showRanking: true } });
    return user;
  });
}

export async function signIn(
  testApp: TestApp,
  email: string,
  password: string = seedPassword,
): Promise<supertest.Agent> {
  const agent = testApp.request();
  await agent.post('/auth/login').send({ email, password }).expect(200);
  return agent;
}
