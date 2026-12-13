import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  FeatureFlagKey,
  FeatureFlagChange,
  FeatureFlagRecord,
  FeatureFlagRepository,
} from '../interfaces/feature-flag.repository';

@Injectable()
export class PrismaFeatureFlagRepository implements FeatureFlagRepository {
  findAll(tx: Tx): Promise<FeatureFlagRecord[]> {
    return tx.featureFlag.findMany({ orderBy: { key: 'asc' } });
  }

  find(tx: Tx, key: FeatureFlagKey): Promise<FeatureFlagRecord | null> {
    return tx.featureFlag.findUnique({ where: { key } });
  }

  async changeIfVersion(tx: Tx, change: FeatureFlagChange): Promise<boolean> {
    const result = await tx.featureFlag.updateMany({
      where: { key: change.key, version: change.expectedVersion },
      data: {
        enabled: change.enabled,
        version: { increment: 1 },
        updatedAt: change.at,
        updatedBy: change.actorId,
      },
    });
    return result.count === 1;
  }
}
