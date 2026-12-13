import type { SubscriptionRecord } from '../src/billing';
import { newId } from '../src/common/ids';
import { addMonths } from '../src/common/sao-paulo-time';
import { DatabaseService } from '../src/database/database.service';
import type { TestApp } from './app';

export async function insertSubscription(
  testApp: TestApp,
  userId: string,
  overrides: Partial<SubscriptionRecord> = {},
): Promise<void> {
  const startedAt = overrides.startedAt ?? new Date();
  const record: SubscriptionRecord = {
    id: newId(),
    method: 'card',
    cardLast4: '4242',
    priceCents: 1990,
    renewsAt: addMonths(startedAt, 1),
    cancelAtPeriodEnd: false,
    endedAt: null,
    ...overrides,
    userId,
    startedAt,
  };
  await testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.subscription.create({ data: record }));
}
