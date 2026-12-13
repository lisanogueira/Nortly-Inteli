import { adminSettingsKit, founderActor } from '../../../test/admin-settings-setup';
import { idleTx } from '../../../test/fakes/database';
import { PublishNoticeUseCase } from './publish-notice.use-case';

function setup() {
  const kit = adminSettingsKit();
  const draft = (title: string) =>
    kit.notices.create(idleTx, { title, text: 'Texto do aviso', actorId: 'f' }, kit.clock.now());
  const useCase = new PublishNoticeUseCase(
    kit.database,
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.notices,
  );
  const run = (noticeId: string, version = 1, key = 'key-00000001') =>
    useCase.execute({ noticeId, body: { version }, idempotencyKey: key, actor: founderActor });
  return { ...kit, draft, run };
}

it('publishes a draft with the publication date', async () => {
  const { draft, run, clock } = setup();
  const notice = await draft('A');
  await expect(run(notice.id)).resolves.toMatchObject({
    status: 'published',
    version: 2,
    publishedAt: clock.now().toISOString(),
  });
});

it('retires the previous published notice and audits both', async () => {
  const { draft, run, audits, notices } = setup();
  const a = await draft('A');
  const b = await draft('B');
  await run(a.id, 1, 'key-00000001');
  await run(b.id, 1, 'key-00000002');
  expect((await notices.findPublished(idleTx))?.id).toBe(b.id);
  expect(audits.events.map((event) => [event.action, event.targetId])).toEqual([
    ['settings.notice_published', a.id],
    ['settings.notice_retired', a.id],
    ['settings.notice_published', b.id],
  ]);
  expect(audits.events[1]).toMatchObject({
    before: { status: 'published', version: 2 },
    after: { status: 'retired', version: 3, replacedBy: b.id },
  });
});

it('answers 409 stale_version and notice_not_draft', async () => {
  const { draft, run } = setup();
  const notice = await draft('A');
  await expect(run(notice.id, 7)).rejects.toMatchObject({ status: 409, code: 'stale_version' });
  await run(notice.id, 1, 'key-00000002');
  await expect(run(notice.id, 2, 'key-00000003')).rejects.toMatchObject({
    status: 409,
    code: 'notice_not_draft',
  });
});
