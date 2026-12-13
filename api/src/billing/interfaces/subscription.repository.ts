import type { Tx } from '../../database/tx';

export type SubscriptionMethod = 'card' | 'pix';

export interface SubscriptionRecord {
  id: string;
  userId: string;
  method: SubscriptionMethod;
  cardLast4: string | null;
  priceCents: number;
  startedAt: Date;
  renewsAt: Date;
  cancelAtPeriodEnd: boolean;
  endedAt: Date | null;
}

export interface SubscriptionRepository {
  findActive(tx: Tx, userId: string): Promise<SubscriptionRecord | null>;
  create(
    tx: Tx,
    record: Omit<SubscriptionRecord, 'cancelAtPeriodEnd' | 'endedAt'>,
  ): Promise<SubscriptionRecord>;
  setCancelAtPeriodEnd(tx: Tx, id: string, value: boolean): Promise<SubscriptionRecord>;
  listDue(tx: Tx, at: Date): Promise<SubscriptionRecord[]>;
  renew(tx: Tx, id: string, from: Date, to: Date): Promise<boolean>;
  end(tx: Tx, id: string, at: Date): Promise<void>;
  lockUser(tx: Tx, userId: string): Promise<void>;
}

export const SUBSCRIPTION_REPOSITORY = Symbol('SUBSCRIPTION_REPOSITORY');
