import { createFailureResolver } from '@admin/shared/lib/api-failure';

export const failureOf = createFailureResolver(
  new Set([
    'stale_version',
    'user_not_found',
    'account_closed',
    'already_banned',
    'not_suspended',
    'idempotency_conflict',
    'invalid_body',
    'invalid_query',
    'recent_mfa_required',
  ]),
);
