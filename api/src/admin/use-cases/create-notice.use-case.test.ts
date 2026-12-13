import { adminSettingsKit, founderActor } from '../../../test/admin-settings-setup';
import { CreateNoticeUseCase } from './create-notice.use-case';

function setup() {
  const kit = adminSettingsKit();
  const useCase = new CreateNoticeUseCase(
    kit.database,
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.notices,
  );
  const run = (key = 'key-00000001') =>
    useCase.execute({
      body: { title: 'Manutenção', text: 'Voltamos em breve' },
      idempotencyKey: key,
      actor: founderActor,
    });
  return { ...kit, run };
}

it('creates a draft with no publication dates', async () => {
  const { run } = setup();
  await expect(run()).resolves.toMatchObject({
    title: 'Manutenção',
    text: 'Voltamos em breve',
    status: 'draft',
    version: 1,
    publishedAt: null,
    retiredAt: null,
  });
});

it('records settings.notice_created and replays the same key', async () => {
  const { run, audits, noticeRepository } = setup();
  const notice = await run();
  await expect(run()).resolves.toEqual(notice);
  expect(noticeRepository.rows).toHaveLength(1);
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'settings.notice_created',
      targetType: 'notice',
      targetId: notice.id,
      after: { status: 'draft', version: 1 },
    }),
  ]);
});
