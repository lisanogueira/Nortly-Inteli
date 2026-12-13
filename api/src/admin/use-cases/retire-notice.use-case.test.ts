import { adminSettingsKit, founderActor } from '../../../test/admin-settings-setup';
import { idleTx } from '../../../test/fakes/database';
import { RetireNoticeUseCase } from './retire-notice.use-case';

async function setup() {
  const kit = adminSettingsKit();
  const notice = await kit.notices.create(
    idleTx,
    { title: 'Manutenção', text: 'Voltamos em breve', actorId: 'f' },
    kit.clock.now(),
  );
  const useCase = new RetireNoticeUseCase(
    kit.database,
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.notices,
  );
  const run = (version: number, key = 'key-00000001') =>
    useCase.execute({
      noticeId: notice.id,
      body: { version },
      idempotencyKey: key,
      actor: founderActor,
    });
  return { ...kit, notice, run };
}

it('retires a published notice and leaves none published', async () => {
  const { run, notices, notice, clock } = await setup();
  await notices.publish(idleTx, notice.id, 1, clock.now());
  await expect(run(2)).resolves.toMatchObject({
    status: 'retired',
    version: 3,
    retiredAt: clock.now().toISOString(),
  });
  expect(await notices.findPublished(idleTx)).toBeNull();
});

it('records settings.notice_retired', async () => {
  const { run, notices, notice, clock, audits } = await setup();
  await notices.publish(idleTx, notice.id, 1, clock.now());
  await run(2);
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'settings.notice_retired',
      targetId: notice.id,
      before: { status: 'published', version: 2 },
      after: { status: 'retired', version: 3 },
    }),
  ]);
});

it('answers 409 notice_not_published for a draft', async () => {
  const { run } = await setup();
  await expect(run(1)).rejects.toMatchObject({ status: 409, code: 'notice_not_published' });
});
