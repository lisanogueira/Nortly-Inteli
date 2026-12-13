import type { CaseRecord } from './interfaces/moderation-case.repository';

export function isTargetAvailable(record: Pick<CaseRecord, 'evidence'>): boolean {
  return record.evidence !== null;
}
