import { auditKit } from '../../../test/audit-setup';
import { PurgeAuditUseCase } from './purge-audit.use-case';

const day = 86_400_000;

function record(kit: ReturnType<typeof auditKit>, action: string, at: Date) {
  return kit.database.transaction((tx) =>
    kit.auditTrail.record(tx, {
      actorId: 'founder',
      actorRole: 'founder',
      action,
      targetType: 'case',
      targetId: action,
      requestId: null,
      at,
    }),
  );
}

it('deletes events older than 365 days and keeps the ones inside the window', async () => {
  const kit = auditKit();
  const now = kit.clock.now();
  await record(kit, 'old', new Date(now.getTime() - 366 * day));
  await record(kit, 'edge', new Date(now.getTime() - 365 * day + 1));
  await record(kit, 'recent', new Date(now.getTime() - 10 * day));
  const purge = new PurgeAuditUseCase(kit.database, kit.audits);
  await expect(purge.execute(now)).resolves.toBe(1);
  expect(kit.audits.actions().sort()).toEqual(['edge', 'recent']);
});

it('keeps an event exactly at the retention boundary', async () => {
  const kit = auditKit();
  const now = kit.clock.now();
  await record(kit, 'boundary', new Date(now.getTime() - 365 * day));
  const purge = new PurgeAuditUseCase(kit.database, kit.audits);
  await expect(purge.execute(now)).resolves.toBe(0);
  expect(kit.audits.actions()).toEqual(['boundary']);
});

it('does nothing on an empty trail', async () => {
  const kit = auditKit();
  const purge = new PurgeAuditUseCase(kit.database, kit.audits);
  await expect(purge.execute(kit.clock.now())).resolves.toBe(0);
});
