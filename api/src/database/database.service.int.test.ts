import { createTestDatabase, type TestDatabase } from '../../test/postgres';
import { newId } from '../common/ids';
import { DatabaseService } from './database.service';

let db: TestDatabase;
let service: DatabaseService;

beforeEach(async () => {
  db = await createTestDatabase();
  service = new DatabaseService({ DATABASE_URL: db.url });
});

afterEach(async () => {
  await service.end();
  await db.drop();
});

it('commits a transaction', async () => {
  await service.transaction((tx) =>
    tx.user.create({
      data: {
        id: newId(),
        email: 'a@nortly.dev',
        name: 'A',
        provider: 'email',
      },
    }),
  );
  expect(await service.transaction((tx) => tx.user.count())).toBe(1);
});

it('rolls back when the callback throws', async () => {
  await expect(
    service.transaction(async (tx) => {
      await tx.user.create({
        data: {
          id: newId(),
          email: 'b@nortly.dev',
          name: 'B',
          provider: 'email',
        },
      });
      throw new Error('boom');
    }),
  ).rejects.toThrow('boom');
  expect(await service.transaction((tx) => tx.user.count())).toBe(0);
});

it('end is idempotent', async () => {
  await service.end();
  await expect(service.end()).resolves.toBeUndefined();
});
