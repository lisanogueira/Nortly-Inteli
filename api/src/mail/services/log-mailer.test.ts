import type { Env } from '../../config/env';
import { LogMailer } from './log-mailer';

class FakeLogger {
  readonly entries: unknown[] = [];

  info(entry: unknown): void {
    this.entries.push(entry);
  }
}

const message = {
  to: 'ana@nortly.dev',
  subject: 'Hello',
  text: 'secret link /redefinir-senha?token=abc',
};

function build(nodeEnv: Env['NODE_ENV']) {
  const logger = new FakeLogger();
  return { logger, mailer: new LogMailer({ NODE_ENV: nodeEnv }, logger) };
}

it('logs recipient, subject and text outside production', async () => {
  const { logger, mailer } = build('development');
  await mailer.send(message);
  expect(logger.entries).toEqual([{ event: 'mail_sent', ...message }]);
});

it('does not deliver real mail', () => {
  expect(build('development').mailer.delivers).toBe(false);
});

it('keeps the text out of the log in production', async () => {
  const { logger, mailer } = build('production');
  await mailer.send(message);
  expect(logger.entries).toEqual([{ event: 'mail_sent', to: 'ana@nortly.dev', subject: 'Hello' }]);
  expect(JSON.stringify(logger.entries)).not.toContain('secret');
});
