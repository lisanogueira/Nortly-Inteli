import { Inject, Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import type { PushMessage, PushSender } from '../interfaces/push-sender';

@Injectable()
export class LogPushSender implements PushSender {
  constructor(@Inject(PinoLogger) private readonly logger: Pick<PinoLogger, 'info'>) {}

  send(message: PushMessage): Promise<void> {
    this.logger.info({
      event: 'push_sent',
      userId: message.userId,
      kind: message.kind,
      title: message.title,
    });
    return Promise.resolve();
  }
}
