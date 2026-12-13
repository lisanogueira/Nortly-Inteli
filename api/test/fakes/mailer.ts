import type { MailMessage, Mailer } from '../../src/mail/interfaces/mailer';

export class FakeMailer implements Mailer {
  readonly sent: MailMessage[] = [];
  delivers = true;
  failure: Error | null = null;

  send(message: MailMessage): Promise<void> {
    if (this.failure) return Promise.reject(this.failure);
    this.sent.push({ ...message });
    return Promise.resolve();
  }
}
