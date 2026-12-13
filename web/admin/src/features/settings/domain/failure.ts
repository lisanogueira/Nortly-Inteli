import { createFailureResolver } from '@admin/shared/lib/api-failure';

export const failureOf = createFailureResolver(
  new Set([
    'stale_version',
    'flag_not_found',
    'partner_not_found',
    'notice_not_found',
    'idempotency_conflict',
    'invalid_body',
  ]),
);
