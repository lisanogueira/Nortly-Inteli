import type { Env } from '../src/config/env';
import { MailOutbox } from '../src/mail/mail-outbox';
import { DeliverMailOutboxUseCase } from '../src/mail/use-cases/deliver-mail-outbox.use-case';
import { FakeClock } from './fakes/clock';
import { fakeDatabase } from './fakes/database';
import { FakeMailOutboxRepository } from './fakes/mail-outbox-repository';
import { FakeMailer } from './fakes/mailer';

export function mailKit(nodeEnv: Env['NODE_ENV'] = 'test') {
  const outboxMessages = new FakeMailOutboxRepository();
  const mailer = new FakeMailer();
  const clock = new FakeClock(new Date('2026-10-24T15:00:00Z'));
  const database = fakeDatabase();
  const mailOutbox = new MailOutbox(outboxMessages, clock);
  const deliverMailOutbox = new DeliverMailOutboxUseCase(database, outboxMessages, mailer, {
    NODE_ENV: nodeEnv,
  });
  return { outboxMessages, mailer, clock, database, mailOutbox, deliverMailOutbox };
}
