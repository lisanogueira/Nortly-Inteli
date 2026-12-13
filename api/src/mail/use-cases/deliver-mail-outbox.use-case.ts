import { Inject, Injectable } from '@nestjs/common';
import { ENV, type Env } from '../../config/env';
import { DatabaseService } from '../../database/database.service';
import {
  MAIL_OUTBOX_REPOSITORY,
  type MailOutboxRepository,
  type OutboxMessage,
} from '../interfaces/mail-outbox.repository';
import { MAILER, type Mailer } from '../interfaces/mailer';

export const mailOutboxMaxAttempts = 5;
const batchSize = 20;
const errorMaxLength = 500;

export interface MailDeliveryResult {
  sent: number;
  failed: number;
}

function describe(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return (message || 'mail_failed').slice(0, errorMaxLength);
}

@Injectable()
export class DeliverMailOutboxUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(MAIL_OUTBOX_REPOSITORY) private readonly messages: MailOutboxRepository,
    @Inject(MAILER) private readonly mailer: Mailer,
    @Inject(ENV) private readonly env: Pick<Env, 'NODE_ENV'>,
  ) {}

  async execute(at: Date): Promise<MailDeliveryResult> {
    const due = await this.database.transaction((tx) =>
      this.messages.listDue(tx, mailOutboxMaxAttempts, batchSize),
    );
    const result: MailDeliveryResult = { sent: 0, failed: 0 };
    for (const message of due) {
      const claimed = await this.database.transaction((tx) =>
        this.messages.claim(tx, message.id, message.attempts),
      );
      if (!claimed) continue;
      const error = await this.attempt(message);
      if (error === null) {
        await this.database.transaction((tx) => this.messages.markSent(tx, message.id, at));
        result.sent += 1;
      } else {
        await this.database.transaction((tx) => this.messages.markFailed(tx, message.id, error));
        result.failed += 1;
      }
    }
    return result;
  }

  private async attempt(message: OutboxMessage): Promise<string | null> {
    if (this.env.NODE_ENV === 'production' && !this.mailer.delivers) return 'no_mail_provider';
    try {
      await this.mailer.send({ to: message.to, subject: message.subject, text: message.text });
      return null;
    } catch (error) {
      return describe(error);
    }
  }
}
