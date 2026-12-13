import { Inject, Injectable } from '@nestjs/common';
import { AppError, NotFoundError } from '../common/app-error';
import type { Tx } from '../database/tx';
import { featureFlagKeys } from './domain/feature-flag-catalog';
import {
  FEATURE_FLAG_REPOSITORY,
  type FeatureFlagKey,
  type FeatureFlagRecord,
  type FeatureFlagRepository,
} from './interfaces/feature-flag.repository';

export interface FlagChangeInput {
  enabled: boolean;
  expectedVersion: number;
  actorId: string | null;
}

export interface FlagChangeOutcome {
  before: FeatureFlagRecord;
  after: FeatureFlagRecord;
}

function flagNotFound(): NotFoundError {
  return new NotFoundError('Feature flag not found', 'flag_not_found');
}

@Injectable()
export class FeatureFlags {
  constructor(@Inject(FEATURE_FLAG_REPOSITORY) private readonly flags: FeatureFlagRepository) {}

  async require(tx: Tx, key: FeatureFlagKey): Promise<void> {
    const flag = await this.flags.find(tx, key);
    if (flag && !flag.enabled) {
      throw new AppError(403, 'feature_disabled', 'This feature is currently unavailable', {
        feature: key,
      });
    }
  }

  async list(tx: Tx): Promise<FeatureFlagRecord[]> {
    const rows = await this.flags.findAll(tx);
    return featureFlagKeys.flatMap((key) => rows.filter((row) => row.key === key));
  }

  async change(
    tx: Tx,
    key: FeatureFlagKey,
    input: FlagChangeInput,
    at: Date,
  ): Promise<FlagChangeOutcome> {
    const before = await this.flags.find(tx, key);
    if (!before) throw flagNotFound();
    const changed = await this.flags.changeIfVersion(tx, {
      key,
      enabled: input.enabled,
      expectedVersion: input.expectedVersion,
      at,
      actorId: input.actorId,
    });
    const after = await this.flags.find(tx, key);
    if (!after) throw flagNotFound();
    if (!changed) {
      throw new AppError(409, 'stale_version', 'The flag changed since it was loaded', {
        currentVersion: after.version,
        status: after.enabled ? 'enabled' : 'disabled',
      });
    }
    return { before, after };
  }
}
