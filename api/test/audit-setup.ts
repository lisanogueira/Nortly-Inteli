import { AuditTrail } from '../src/audit/audit-trail';
import { IdempotencyLedger } from '../src/audit/idempotency-ledger';
import { FakeAuditRepository } from './fakes/audit-repository';
import { FakeClock } from './fakes/clock';
import { fakeDatabase } from './fakes/database';
import { FakeIdempotencyRepository } from './fakes/idempotency-repository';

export function auditKit() {
  const audits = new FakeAuditRepository();
  const idempotency = new FakeIdempotencyRepository();
  const clock = new FakeClock(new Date('2026-10-24T15:00:00Z'));
  const database = fakeDatabase();
  const auditTrail = new AuditTrail(audits);
  const idempotencyLedger = new IdempotencyLedger(idempotency, clock);
  return { audits, idempotency, clock, database, auditTrail, idempotencyLedger };
}
