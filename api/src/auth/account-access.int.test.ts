import { createTestDatabase, type TestDatabase } from '../../test/postgres';
import { newId } from '../common/ids';
import { DatabaseService } from '../database/database.service';
import { AccountAccess } from './account-access';
import { PrismaAccountSanctionRepository } from './repositories/prisma-account-sanction.repository';
import { PrismaRefreshTokenRepository } from './repositories/prisma-refresh-token.repository';

let db: TestDatabase;
let database: DatabaseService;
let access: AccountAccess;
let userId: string;

const at = new Date('2026-10-26T15:00:00Z');

beforeEach(async () => {
  db = await createTestDatabase();
  database = new DatabaseService({ DATABASE_URL: db.url });
  access = new AccountAccess(
    new PrismaAccountSanctionRepository(),
    new PrismaRefreshTokenRepository(),
  );
  userId = newId();
  await database.transaction((tx) =>
    tx.user.create({
      data: { id: userId, email: 'ana@nortly.dev', name: 'Ana', provider: 'email' },
    }),
  );
});

afterEach(async () => {
  await database.end();
  await db.drop();
});

function command(expectedVersion: number | null = null) {
  return { userId, reason: 'Conteúdo ofensivo', caseId: null, actorId: 'staff-1', expectedVersion };
}

async function addTokens(): Promise<void> {
  await database.transaction(async (tx) => {
    for (const family of ['f1', 'f2']) {
      await tx.refreshToken.create({
        data: {
          id: newId(),
          userId,
          tokenHash: `hash-${family}`,
          familyId: family,
          expiresAt: new Date('2026-12-01T00:00:00Z'),
        },
      });
    }
  });
}

it('expires a suspension by the clock when the end date is in the past', async () => {
  await database.transaction((tx) => access.suspend(tx, { ...command(), days: 7 }, at));
  const during = await database.transaction((tx) => access.state(tx, userId, at));
  expect(during).toEqual({ status: 'suspended', until: new Date('2026-11-02T15:00:00Z') });
  await database.transaction((tx) =>
    tx.accountSanction.updateMany({ data: { endsAt: new Date('2026-10-26T14:59:00Z') } }),
  );
  await expect(database.transaction((tx) => access.state(tx, userId, at))).resolves.toEqual({
    status: 'open',
  });
});

it('keeps a ban after lift and answers not_suspended', async () => {
  await database.transaction((tx) => access.ban(tx, command(), at));
  await expect(
    database.transaction((tx) =>
      access.lift(tx, { userId, actorId: 'staff-1', expectedVersion: null }, at),
    ),
  ).rejects.toMatchObject({ code: 'not_suspended' });
  await expect(database.transaction((tx) => access.state(tx, userId, at))).resolves.toEqual({
    status: 'banned',
  });
});

it('revokes every refresh family and bumps the admin version', async () => {
  await addTokens();
  const outcome = await database.transaction((tx) =>
    access.suspend(tx, { ...command(1), days: 3 }, at),
  );
  expect(outcome.version).toBe(2);
  const tokens = await database.transaction((tx) => tx.refreshToken.findMany());
  expect(tokens.map((token) => token.revokedAt)).toEqual([at, at]);
  await expect(
    database.transaction((tx) => access.suspend(tx, { ...command(1), days: 3 }, at)),
  ).rejects.toMatchObject({ code: 'stale_version', details: { currentVersion: 2 } });
});

it('closes the state of a closed account', async () => {
  await database.transaction((tx) =>
    tx.user.update({ where: { id: userId }, data: { closedAt: at } }),
  );
  await expect(database.transaction((tx) => access.state(tx, userId, at))).resolves.toEqual({
    status: 'closed',
  });
  await expect(database.transaction((tx) => access.ban(tx, command(), at))).rejects.toMatchObject({
    code: 'account_closed',
  });
});
