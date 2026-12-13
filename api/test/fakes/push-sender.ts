import type { PushMessage, PushSender } from '../../src/notifications/interfaces/push-sender';

export class FakePushSender implements PushSender {
  readonly sent: PushMessage[] = [];
  failing = false;

  send(message: PushMessage): Promise<void> {
    if (this.failing) return Promise.reject(new Error('push unavailable'));
    this.sent.push(message);
    return Promise.resolve();
  }
}
