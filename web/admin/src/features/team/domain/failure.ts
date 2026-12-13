import { createFailureResolver } from '@admin/shared/lib/api-failure';

export const failureOf = createFailureResolver(
  new Set([
    'stale_version',
    'member_exists',
    'invite_pending',
    'last_founder',
    'self_change',
    'self_reset',
    'member_not_found',
    'invite_not_found',
    'idempotency_conflict',
    'invalid_body',
    'recent_mfa_required',
  ]),
);
