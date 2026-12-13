import { featureFlagKeys } from '../settings/domain/feature-flag-catalog';
import type { Tx } from './tx';

export async function seedSettings(tx: Tx, now: Date): Promise<void> {
  await tx.featureFlag.createMany({
    data: featureFlagKeys.map((key) => ({ key, enabled: true, updatedAt: now })),
    skipDuplicates: true,
  });
}
