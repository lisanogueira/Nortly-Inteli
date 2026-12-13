import { auditKit } from '../../../test/audit-setup';
import { PurgeIdempotencyUseCase } from './purge-idempotency.use-case';

const minute = 60_000;
const hour = 3_600_000;

function record(key: string, createdAt: Date) {
  return {
    memberId: 'founder',
    key,
    scope: 'mentorship.decide',
    payloadHash: 'hash',
    response: { ok: true },
    createdAt,
  };
}

it('deletes records older than twenty-four hours and keeps the newer ones', async () => {
  const kit = auditKit();
  const now = kit.clock.now();
  kit.idempotency.records.push(
    record('old', new Date(now.getTime() - 24 * hour - minute)),
    record('fresh', new Date(now.getTime() - 24 * hour + minute)),
  );
  const purge = new PurgeIdempotencyUseCase(kit.database, kit.idempotency);
  await expect(purge.execute(now)).resolves.toBe(1);
  expect(kit.idempotency.records.map((row) => row.key)).toEqual(['fresh']);
});

it('does nothing when no record is due', async () => {
  const kit = auditKit();
  const purge = new PurgeIdempotencyUseCase(kit.database, kit.idempotency);
  await expect(purge.execute(kit.clock.now())).resolves.toBe(0);
});
