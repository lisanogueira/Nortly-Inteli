import { createTestApp } from '../../test/app';
import { FakeMailer } from '../../test/fakes/mailer';
import { createTestDatabase, type TestDatabase } from '../../test/postgres';
import { systemClock } from '../common/clock';
import type { Env } from '../config/env';
import { DatabaseService } from '../database/database.service';
import { MailOutbox } from './mail-outbox';
import { PrismaMailOutboxRepository } from './repositories/prisma-mail-outbox.repository';
import { DeliverMailOutboxUseCase } from './use-cases/deliver-mail-outbox.use-case';

let db: TestDatabase;
let database: DatabaseService;
let mailer: FakeMailer;
let outbox: MailOutbox;

const invite = { to: 'bia@nortly.dev', subject: 'Convite', text: 'Entre no Admin' };

beforeEach(async () => {
  db = await createTestDatabase();
  database = new DatabaseService({ DATABASE_URL: db.url });
  mailer = new FakeMailer();
  outbox = new MailOutbox(new PrismaMailOutboxRepository(), systemClock);
});

afterEach(async () => {
  await database.end();
  await db.drop();
});

function deliver(nodeEnv: Env['NODE_ENV'] = 'test') {
  return new DeliverMailOutboxUseCase(database, new PrismaMailOutboxRepository(), mailer, {
    NODE_ENV: nodeEnv,
  });
}

function rows() {
  return database.transaction((tx) => tx.mailOutbox.findMany({ orderBy: { createdAt: 'asc' } }));
}

it('keeps the message only when the caller commits', async () => {
  await expect(
    database.transaction(async (tx) => {
      await outbox.enqueue(tx, invite);
      throw new Error('caller failed');
    }),
  ).rejects.toThrow('caller failed');
  expect(await rows()).toEqual([]);
  const id = await database.transaction((tx) => outbox.enqueue(tx, invite));
  expect(await rows()).toMatchObject([{ id, status: 'pending', attempts: 0, sentAt: null }]);
});

it('sends once, marks sent and never resends', async () => {
  await database.transaction((tx) => outbox.enqueue(tx, invite));
  const at = new Date('2026-10-24T15:00:00.000Z');
  await expect(deliver().execute(at)).resolves.toEqual({ sent: 1, failed: 0 });
  await expect(deliver().execute(at)).resolves.toEqual({ sent: 0, failed: 0 });
  expect(mailer.sent).toEqual([invite]);
  expect(await rows()).toMatchObject([
    { status: 'sent', attempts: 1, sentAt: at, lastError: null },
  ]);
});

it('records failures and gives up after five attempts', async () => {
  await database.transaction((tx) => outbox.enqueue(tx, invite));
  mailer.failure = new Error('smtp down');
  for (let run = 0; run < 6; run += 1) await deliver().execute(new Date());
  expect(await rows()).toMatchObject([
    { status: 'failed', attempts: 5, lastError: 'smtp down', sentAt: null },
  ]);
});

it('fails with no_mail_provider in production with the log mailer', async () => {
  await database.transaction((tx) => outbox.enqueue(tx, invite));
  mailer.delivers = false;
  await expect(deliver('production').execute(new Date())).resolves.toEqual({
    sent: 0,
    failed: 1,
  });
  expect(mailer.sent).toEqual([]);
  expect(await rows()).toMatchObject([
    { status: 'failed', attempts: 1, lastError: 'no_mail_provider' },
  ]);
});

it('wires the outbox and the delivery into the application', async () => {
  const testApp = await createTestApp();
  try {
    expect(testApp.app.get(MailOutbox)).toBeInstanceOf(MailOutbox);
    expect(testApp.app.get(DeliverMailOutboxUseCase)).toBeInstanceOf(DeliverMailOutboxUseCase);
  } finally {
    await testApp.close();
  }
});
