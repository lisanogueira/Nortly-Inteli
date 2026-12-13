import type {
  MailOutboxRepository,
  NewOutboxMessage,
  OutboxMessage,
  OutboxStatus,
} from '../../src/mail/interfaces/mail-outbox.repository';

export class FakeMailOutboxRepository implements MailOutboxRepository {
  readonly messages: OutboxMessage[] = [];

  insert(_tx: unknown, message: NewOutboxMessage): Promise<void> {
    this.messages.push({
      ...message,
      status: 'pending',
      attempts: 0,
      lastError: null,
      sentAt: null,
    });
    return Promise.resolve();
  }

  listDue(_tx: unknown, maxAttempts: number, limit: number): Promise<OutboxMessage[]> {
    return Promise.resolve(
      this.messages
        .filter((message) => message.status !== 'sent' && message.attempts < maxAttempts)
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        .slice(0, limit)
        .map((message) => ({ ...message })),
    );
  }

  claim(_tx: unknown, id: string, attempts: number): Promise<boolean> {
    const message = this.find(id);
    if (!message || message.status === 'sent' || message.attempts !== attempts) {
      return Promise.resolve(false);
    }
    message.attempts += 1;
    return Promise.resolve(true);
  }

  markSent(_tx: unknown, id: string, at: Date): Promise<void> {
    const message = this.find(id);
    if (message && message.status !== 'sent') {
      Object.assign(message, { status: 'sent', sentAt: at, lastError: null });
    }
    return Promise.resolve();
  }

  markFailed(_tx: unknown, id: string, error: string): Promise<void> {
    const message = this.find(id);
    if (message && message.status !== 'sent') {
      Object.assign(message, { status: 'failed', lastError: error });
    }
    return Promise.resolve();
  }

  findStatuses(_tx: unknown, ids: readonly string[]): Promise<Map<string, OutboxStatus>> {
    const found = this.messages.filter((message) => ids.includes(message.id));
    return Promise.resolve(new Map(found.map((message) => [message.id, message.status])));
  }

  private find(id: string): OutboxMessage | undefined {
    return this.messages.find((message) => message.id === id);
  }
}
