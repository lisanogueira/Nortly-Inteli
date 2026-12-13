import { createFailureResolver } from '@admin/shared/lib/api-failure';

export const failureOf = createFailureResolver(
  new Set([
    'stale_version',
    'case_resolved',
    'case_not_found',
    'action_not_allowed',
    'undo_expired',
    'undo_not_applicable',
    'idempotency_conflict',
    'invalid_body',
  ]),
);
