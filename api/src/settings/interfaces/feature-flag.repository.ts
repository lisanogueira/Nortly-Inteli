import type { Tx } from '../../database/tx';

export type FeatureFlagKey = 'resume_analysis' | 'interview' | 'room_creation';

export interface FeatureFlagRecord {
  key: FeatureFlagKey;
  enabled: boolean;
  version: number;
  updatedAt: Date;
  updatedBy: string | null;
}

export interface FeatureFlagChange {
  key: FeatureFlagKey;
  enabled: boolean;
  expectedVersion: number;
  at: Date;
  actorId: string | null;
}

export interface FeatureFlagRepository {
  findAll(tx: Tx): Promise<FeatureFlagRecord[]>;
  find(tx: Tx, key: FeatureFlagKey): Promise<FeatureFlagRecord | null>;
  changeIfVersion(tx: Tx, change: FeatureFlagChange): Promise<boolean>;
}

export const FEATURE_FLAG_REPOSITORY = Symbol('FEATURE_FLAG_REPOSITORY');
