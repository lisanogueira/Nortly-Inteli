import type { Tx } from '../../src/database/tx';
import type {
  FeatureFlagKey,
  FeatureFlagChange,
  FeatureFlagRecord,
  FeatureFlagRepository,
} from '../../src/settings/interfaces/feature-flag.repository';

export class FakeFeatureFlagRepository implements FeatureFlagRepository {
  readonly flags = new Map<FeatureFlagKey, FeatureFlagRecord>();

  seed(at: Date): void {
    for (const key of ['resume_analysis', 'interview', 'room_creation'] as const) {
      this.flags.set(key, { key, enabled: true, version: 1, updatedAt: at, updatedBy: null });
    }
  }

  disable(key: FeatureFlagKey): void {
    const flag = this.flags.get(key);
    if (flag) this.flags.set(key, { ...flag, enabled: false });
  }

  findAll(): Promise<FeatureFlagRecord[]> {
    return Promise.resolve([...this.flags.values()]);
  }

  find(_tx: Tx, key: FeatureFlagKey): Promise<FeatureFlagRecord | null> {
    return Promise.resolve(this.flags.get(key) ?? null);
  }

  changeIfVersion(_tx: Tx, change: FeatureFlagChange): Promise<boolean> {
    const flag = this.flags.get(change.key);
    if (!flag) return Promise.resolve(false);
    if (flag.version !== change.expectedVersion) return Promise.resolve(false);
    this.flags.set(change.key, {
      ...flag,
      enabled: change.enabled,
      version: flag.version + 1,
      updatedAt: change.at,
      updatedBy: change.actorId,
    });
    return Promise.resolve(true);
  }
}
