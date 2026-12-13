import { Inject, Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { ENV, type Env } from '../../config/env';
import type { MailMessage, Mailer } from '../interfaces/mailer';

@Injectable()
export class LogMailer implements Mailer {
  readonly delivers = false;

  constructor(
    @Inject(ENV) private readonly env: Pick<Env, 'NODE_ENV'>,
    @Inject(PinoLogger) private readonly logger: Pick<PinoLogger, 'info'>,
  ) {}

  send(message: MailMessage): Promise<void> {
    if (this.env.NODE_ENV === 'production') {
      this.logger.info({ event: 'mail_sent', to: message.to, subject: message.subject });
    } else {
      this.logger.info({ event: 'mail_sent', ...message });
    }
    return Promise.resolve();
  }
}
