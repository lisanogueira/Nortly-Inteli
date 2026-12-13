import { adminSettingsKit, founderActor } from '../../../test/admin-settings-setup';
import { idleTx } from '../../../test/fakes/database';
import { UpdateNoticeUseCase } from './update-notice.use-case';

async function setup() {
  const kit = adminSettingsKit();
  const notice = await kit.notices.create(
    idleTx,
    { title: 'Manutenção', text: 'Voltamos em breve', actorId: 'f' },
    kit.clock.now(),
  );
  const useCase = new UpdateNoticeUseCase(
    kit.database,
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.notices,
  );
  const run = (body: { title?: string; text?: string; version: number }, key = 'key-00000001') =>
    useCase.execute({ noticeId: notice.id, body, idempotencyKey: key, actor: founderActor });
  return { ...kit, notice, run };
}

it('edits a draft and answers the new version', async () => {
  const { run } = await setup();
  await expect(run({ title: 'Nova manutenção', version: 1 })).resolves.toMatchObject({
    title: 'Nova manutenção',
    text: 'Voltamos em breve',
    version: 2,
  });
});

it('records settings.notice_updated', async () => {
  const { run, audits } = await setup();
  await run({ text: 'Texto novo', version: 1 });
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'settings.notice_updated',
      before: { status: 'draft', version: 1 },
      after: { status: 'draft', version: 2 },
    }),
  ]);
});

it('answers 409 notice_not_draft for a published notice', async () => {
  const { run, notices, notice, clock } = await setup();
  await notices.publish(idleTx, notice.id, 1, clock.now());
  await expect(run({ title: 'Outro título', version: 2 })).rejects.toMatchObject({
    status: 409,
    code: 'notice_not_draft',
  });
});

it('answers stale_version with the current version', async () => {
  const { run } = await setup();
  await run({ title: 'Outro título', version: 1 });
  await expect(run({ title: 'Mais um', version: 1 }, 'key-00000002')).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 2, status: 'draft' },
  });
});
