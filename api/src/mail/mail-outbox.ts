import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../common/clock';
import { normalizeEmail } from '../common/email';
import { newId } from '../common/ids';
import type { Tx } from '../database/tx';
import {
  MAIL_OUTBOX_REPOSITORY,
  type MailOutboxRepository,
  type OutboxStatus,
} from './interfaces/mail-outbox.repository';
import type { MailMessage } from './interfaces/mailer';

@Injectable()
export class MailOutbox {
  constructor(
    @Inject(MAIL_OUTBOX_REPOSITORY) private readonly messages: MailOutboxRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async enqueue(tx: Tx, message: MailMessage): Promise<string> {
    const id = newId();
    await this.messages.insert(tx, {
      id,
      to: normalizeEmail(message.to),
      subject: message.subject,
      text: message.text,
      createdAt: this.clock.now(),
    });
    return id;
  }

  statusesOf(tx: Tx, ids: readonly string[]): Promise<Map<string, OutboxStatus>> {
    return this.messages.findStatuses(tx, ids);
  }
}
