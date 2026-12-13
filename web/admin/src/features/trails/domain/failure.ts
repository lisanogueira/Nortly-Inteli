import { toApiError } from '@/shared/lib/api-error';

export type FailureKind = 'forbidden' | 'conflict' | 'invalid' | 'failure';

const specificCodes = new Set([
  'stale_version',
  'not_in_review',
  'undo_expired',
  'undo_not_applicable',
  'already_converted',
  'draft_not_publishable',
  'draft_not_found',
  'trail_not_found',
  'career_not_found',
  'recent_mfa_required',
]);

export interface Failure {
  kind: FailureKind;
  key: string;
  details: unknown;
}

function kindOf(status: number): FailureKind {
  if (status === 403) return 'forbidden';
  if (status === 409) return 'conflict';
  if (status === 422) return 'invalid';
  return 'failure';
}

export function failureOf(error: unknown): Failure {
  const { status, code, details } = toApiError(error);
  return {
    kind: kindOf(status),
    key: specificCodes.has(code) ? code : kindOf(status),
    details,
  };
}
