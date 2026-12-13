import { LogPushSender } from './log-push-sender';

class FakeLogger {
  readonly entries: unknown[] = [];

  info(entry: unknown): void {
    this.entries.push(entry);
  }
}

it('logs the delivery without the body', async () => {
  const logger = new FakeLogger();
  await new LogPushSender(logger).send({
    userId: 'u1',
    kind: 'community',
    title: 'Bia respondeu',
    body: 'segredo',
  });
  expect(logger.entries).toEqual([
    { event: 'push_sent', userId: 'u1', kind: 'community', title: 'Bia respondeu' },
  ]);
});
