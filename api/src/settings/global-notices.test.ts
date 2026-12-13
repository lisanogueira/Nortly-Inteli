import { idleTx } from '../../test/fakes/database';
import { settingsKit } from '../../test/settings-setup';

const first = new Date('2026-10-24T10:00:00Z');
const second = new Date('2026-10-25T10:00:00Z');

async function draft(kit: ReturnType<typeof settingsKit>, title = 'Manutenção') {
  return kit.notices.create(
    idleTx,
    { title, text: 'Voltamos em breve', actorId: 'founder' },
    first,
  );
}

it('creates a draft at version one', async () => {
  const kit = settingsKit();
  expect(await draft(kit)).toMatchObject({
    title: 'Manutenção',
    status: 'draft',
    version: 1,
    createdBy: 'founder',
    publishedAt: null,
    retiredAt: null,
  });
});

it('edits a draft and bumps the version', async () => {
  const kit = settingsKit();
  const notice = await draft(kit);
  const outcome = await kit.notices.update(idleTx, notice.id, {
    title: 'Novo',
    expectedVersion: 1,
  });
  expect(outcome.after).toMatchObject({ title: 'Novo', text: 'Voltamos em breve', version: 2 });
});

it('answers 409 notice_not_draft when editing a published notice', async () => {
  const kit = settingsKit();
  const notice = await draft(kit);
  await kit.notices.publish(idleTx, notice.id, 1, second);
  await expect(
    kit.notices.update(idleTx, notice.id, { title: 'Novo', expectedVersion: 2 }),
  ).rejects.toMatchObject({ status: 409, code: 'notice_not_draft' });
});

it('answers 409 stale_version with the current status', async () => {
  const kit = settingsKit();
  const notice = await draft(kit);
  await kit.notices.update(idleTx, notice.id, { title: 'Novo', expectedVersion: 1 });
  await expect(
    kit.notices.update(idleTx, notice.id, { title: 'Outro', expectedVersion: 1 }),
  ).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 2, status: 'draft' },
  });
});

it('publishes and retires the previous published notice in the same call', async () => {
  const kit = settingsKit();
  const a = await draft(kit, 'A');
  const b = await draft(kit, 'B');
  await kit.notices.publish(idleTx, a.id, 1, first);
  const outcome = await kit.notices.publish(idleTx, b.id, 1, second);
  expect(outcome.notice).toMatchObject({ id: b.id, status: 'published', publishedAt: second });
  expect(outcome.retired).toMatchObject({ id: a.id, status: 'retired', retiredAt: second });
  expect((await kit.notices.findPublished(idleTx))?.id).toBe(b.id);
});

it('publishes with no previous notice', async () => {
  const kit = settingsKit();
  const notice = await draft(kit);
  const outcome = await kit.notices.publish(idleTx, notice.id, 1, second);
  expect(outcome.retired).toBeNull();
});

it('only publishes a draft', async () => {
  const kit = settingsKit();
  const notice = await draft(kit);
  await kit.notices.publish(idleTx, notice.id, 1, second);
  await expect(kit.notices.publish(idleTx, notice.id, 2, second)).rejects.toMatchObject({
    status: 409,
    code: 'notice_not_draft',
  });
});

it('retires a published notice and leaves none published', async () => {
  const kit = settingsKit();
  const notice = await draft(kit);
  await kit.notices.publish(idleTx, notice.id, 1, first);
  const outcome = await kit.notices.retire(idleTx, notice.id, 2, second);
  expect(outcome.after).toMatchObject({ status: 'retired', retiredAt: second, version: 3 });
  expect(await kit.notices.findPublished(idleTx)).toBeNull();
});

it('only retires a published notice', async () => {
  const kit = settingsKit();
  const notice = await draft(kit);
  await expect(kit.notices.retire(idleTx, notice.id, 1, second)).rejects.toMatchObject({
    status: 409,
    code: 'notice_not_published',
  });
});

it('answers 404 notice_not_found', async () => {
  const kit = settingsKit();
  await expect(kit.notices.retire(idleTx, 'missing', 1, second)).rejects.toMatchObject({
    status: 404,
    code: 'notice_not_found',
  });
});
