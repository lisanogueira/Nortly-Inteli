import {
  caseReasons,
  type CaseReason,
  type CaseReasonCounts,
} from './interfaces/moderation-case.repository';

export function emptyReasons(): CaseReasonCounts {
  return { spam: 0, offensive: 0, misinformation: 0, inappropriate: 0, other: 0 };
}

export function withReason(reasons: CaseReasonCounts, reason: CaseReason): CaseReasonCounts {
  return { ...reasons, [reason]: reasons[reason] + 1 };
}

export function topReason(reasons: CaseReasonCounts): CaseReason {
  return caseReasons.reduce<CaseReason>(
    (top, reason) => (reasons[reason] > reasons[top] ? reason : top),
    'other',
  );
}
