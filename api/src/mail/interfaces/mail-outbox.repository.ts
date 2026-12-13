import type { Tx } from '../../database/tx';

export type OutboxStatus = 'pending' | 'sent' | 'failed';

export interface OutboxMessage {
  id: string;
  to: string;
  subject: string;
  text: string;
  status: OutboxStatus;
  attempts: number;
  lastError: string | null;
  createdAt: Date;
  sentAt: Date | null;
}

export type NewOutboxMessage = Pick<OutboxMessage, 'id' | 'to' | 'subject' | 'text' | 'createdAt'>;

export interface MailOutboxRepository {
  insert(tx: Tx, message: NewOutboxMessage): Promise<void>;
  listDue(tx: Tx, maxAttempts: number, limit: number): Promise<OutboxMessage[]>;
  claim(tx: Tx, id: string, attempts: number): Promise<boolean>;
  markSent(tx: Tx, id: string, at: Date): Promise<void>;
  markFailed(tx: Tx, id: string, error: string): Promise<void>;
  findStatuses(tx: Tx, ids: readonly string[]): Promise<Map<string, OutboxStatus>>;
}

export const MAIL_OUTBOX_REPOSITORY = Symbol('MAIL_OUTBOX_REPOSITORY');
