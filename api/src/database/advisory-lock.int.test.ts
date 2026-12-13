import { createTestDatabase, type TestDatabase } from '../../test/postgres';
import { lockFor } from './advisory-lock';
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

function deferred() {
  let resolve: () => void = () => undefined;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function pause(milliseconds: number): Promise<void> {
  return new Promise((done) => setTimeout(done, milliseconds));
}

it('holds the second transaction until the first one commits', async () => {
  const order: string[] = [];
  const release = deferred();
  const firstLocked = deferred();
  const first = service.transaction(async (tx) => {
    await lockFor(tx, 'k');
    order.push('first locked');
    firstLocked.resolve();
    await release.promise;
    order.push('first done');
  });
  await firstLocked.promise;
  const second = service.transaction(async (tx) => {
    await lockFor(tx, 'k');
    order.push('second locked');
  });
  await pause(300);
  expect(order).toEqual(['first locked']);
  release.resolve();
  await Promise.all([first, second]);
  expect(order).toEqual(['first locked', 'first done', 'second locked']);
});

it('does not block transactions with different keys', async () => {
  const release = deferred();
  const firstLocked = deferred();
  const first = service.transaction(async (tx) => {
    await lockFor(tx, 'a');
    firstLocked.resolve();
    await release.promise;
  });
  await firstLocked.promise;
  await service.transaction((tx) => lockFor(tx, 'b'));
  release.resolve();
  await first;
});
