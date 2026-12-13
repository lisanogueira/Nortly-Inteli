import { mailKit } from '../../../test/mail-setup';
import { mailOutboxMaxAttempts } from './deliver-mail-outbox.use-case';

const invite = { to: ' Bia@Nortly.dev ', subject: 'Convite', text: 'Entre no Admin' };

async function enqueued(kit: ReturnType<typeof mailKit>, count = 1): Promise<string[]> {
  const ids: string[] = [];
  for (let index = 0; index < count; index += 1) {
    ids.push(await kit.database.transaction((tx) => kit.mailOutbox.enqueue(tx, invite)));
    kit.clock.advance(1000);
  }
  return ids;
}

it('enqueues a pending message with the normalized recipient', async () => {
  const kit = mailKit();
  const [id] = await enqueued(kit);
  expect(kit.outboxMessages.messages).toEqual([
    {
      id,
      to: 'bia@nortly.dev',
      subject: 'Convite',
      text: 'Entre no Admin',
      status: 'pending',
      attempts: 0,
      lastError: null,
      createdAt: new Date('2026-10-24T15:00:00Z'),
      sentAt: null,
    },
  ]);
});

it('sends pending messages in order and marks them sent', async () => {
  const kit = mailKit();
  await enqueued(kit, 2);
  const at = kit.clock.now();
  await expect(kit.deliverMailOutbox.execute(at)).resolves.toEqual({ sent: 2, failed: 0 });
  expect(kit.mailer.sent).toEqual([
    { to: 'bia@nortly.dev', subject: 'Convite', text: 'Entre no Admin' },
    { to: 'bia@nortly.dev', subject: 'Convite', text: 'Entre no Admin' },
  ]);
  expect(kit.outboxMessages.messages).toMatchObject([
    { status: 'sent', attempts: 1, sentAt: at },
    { status: 'sent', attempts: 1, sentAt: at },
  ]);
});

it('never sends a message again after it was sent', async () => {
  const kit = mailKit();
  await enqueued(kit);
  await kit.deliverMailOutbox.execute(kit.clock.now());
  await expect(kit.deliverMailOutbox.execute(kit.clock.now())).resolves.toEqual({
    sent: 0,
    failed: 0,
  });
  expect(kit.mailer.sent).toHaveLength(1);
});

it('marks a mailer failure with attempts and last error and stops after five tries', async () => {
  const kit = mailKit();
  await enqueued(kit);
  kit.mailer.failure = new Error('smtp down');
  for (let run = 0; run < mailOutboxMaxAttempts + 2; run += 1) {
    await kit.deliverMailOutbox.execute(kit.clock.now());
  }
  expect(kit.outboxMessages.messages[0]).toMatchObject({
    status: 'failed',
    attempts: 5,
    lastError: 'smtp down',
    sentAt: null,
  });
});

it('retries a failed message and clears the error once it is sent', async () => {
  const kit = mailKit();
  await enqueued(kit);
  kit.mailer.failure = new Error('timeout');
  await kit.deliverMailOutbox.execute(kit.clock.now());
  kit.mailer.failure = null;
  await expect(kit.deliverMailOutbox.execute(kit.clock.now())).resolves.toEqual({
    sent: 1,
    failed: 0,
  });
  expect(kit.outboxMessages.messages[0]).toMatchObject({
    status: 'sent',
    attempts: 2,
    lastError: null,
  });
});

it('fails with no_mail_provider in production when the mailer does not deliver', async () => {
  const kit = mailKit('production');
  kit.mailer.delivers = false;
  await enqueued(kit);
  await expect(kit.deliverMailOutbox.execute(kit.clock.now())).resolves.toEqual({
    sent: 0,
    failed: 1,
  });
  expect(kit.mailer.sent).toEqual([]);
  expect(kit.outboxMessages.messages[0]).toMatchObject({
    status: 'failed',
    attempts: 1,
    lastError: 'no_mail_provider',
  });
});

it('uses a non-delivering mailer outside production', async () => {
  const kit = mailKit('development');
  kit.mailer.delivers = false;
  await enqueued(kit);
  await expect(kit.deliverMailOutbox.execute(kit.clock.now())).resolves.toEqual({
    sent: 1,
    failed: 0,
  });
});

it('describes a failure without a message', async () => {
  const kit = mailKit();
  await enqueued(kit);
  kit.mailer.failure = new Error('');
  await kit.deliverMailOutbox.execute(kit.clock.now());
  expect(kit.outboxMessages.messages[0]?.lastError).toBe('mail_failed');
});

it('skips a message another worker already claimed', async () => {
  const kit = mailKit();
  await enqueued(kit);
  vi.spyOn(kit.outboxMessages, 'claim').mockResolvedValue(false);
  await expect(kit.deliverMailOutbox.execute(kit.clock.now())).resolves.toEqual({
    sent: 0,
    failed: 0,
  });
  expect(kit.mailer.sent).toEqual([]);
});
