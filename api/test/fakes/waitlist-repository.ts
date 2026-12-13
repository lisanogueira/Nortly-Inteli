import type {
  WaitlistEntryRecord,
  WaitlistRepository,
} from '../../src/onboarding/interfaces/waitlist.repository';

export class FakeWaitlistRepository implements WaitlistRepository {
  readonly entries: WaitlistEntryRecord[] = [];

  add(_tx: unknown, entry: WaitlistEntryRecord): Promise<void> {
    const exists = this.entries.some(
      (candidate) => candidate.careerId === entry.careerId && candidate.userId === entry.userId,
    );
    if (!exists) this.entries.push({ ...entry });
    return Promise.resolve();
  }
}
