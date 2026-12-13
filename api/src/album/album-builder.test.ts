import { albumKit } from '../../test/album-setup';

const at = new Date('2026-10-21T15:00:00Z');

async function sync(kit = albumKit()) {
  return { kit, album: await kit.database.transaction((tx) => kit.builder.sync(tx, 'u1', at)) };
}

async function awardStage(kit: ReturnType<typeof albumKit>, stageId: string): Promise<void> {
  await kit.database.transaction((tx) =>
    kit.ledger.award(tx, 'u1', {
      kind: 'stage',
      sourceId: stageId,
      title: 'Etapa',
      detail: 'Etapa concluída',
      xp: 50,
      occurredAt: at,
    }),
  );
}

function unlockedIds(album: { stickers: { id: string; unlocked: boolean }[] }): string[] {
  return album.stickers.filter((sticker) => sticker.unlocked).map((sticker) => sticker.id);
}

it('lists the thirteen stickers in order with their groups', async () => {
  const { album } = await sync();
  expect(album.total).toBe(13);
  expect(album.stickers.map((sticker) => sticker.id).slice(0, 5)).toEqual([
    'welcome',
    'first-day',
    'fire-week',
    'full-month',
    'first-task',
  ]);
  expect(album.stickers[0]).toEqual({ id: 'welcome', group: 'habit', unlocked: true, isNew: true });
});

it('unlocks only welcome for a fresh onboarded user', async () => {
  const { album } = await sync();
  expect(unlockedIds(album)).toEqual(['welcome']);
  expect(album.unlockedCount).toBe(1);
});

it('unlocks nothing before onboarding', async () => {
  const { album } = await sync(albumKit(null));
  expect(album.unlockedCount).toBe(0);
});

it('derives study stickers from the trail', async () => {
  const kit = albumKit();
  await kit.database.transaction((tx) => kit.trails.enroll(tx, 'u1', 'eixo-prova', at));
  kit.attempts.pass('u1', 'be-t1', 3);
  kit.attempts.pass('u1', 'be-t2', 2);
  await awardStage(kit, 'be-s1');
  kit.activities.addDays('u1', ['2026-10-21']);
  const { album } = await sync(kit);
  expect(unlockedIds(album)).toEqual([
    'welcome',
    'first-day',
    'first-task',
    'first-try',
    'stage-closed',
    'with-mentor',
  ]);
});

it('unlocks the trail sticker once everything is passed', async () => {
  const kit = albumKit();
  await kit.database.transaction((tx) => kit.trails.enroll(tx, 'u1', 'eixo-prova', at));
  for (const id of ['be-t1', 'be-t2', 'be-t3', 'be-t4']) kit.attempts.pass('u1', id, 3);
  expect(unlockedIds((await sync(kit)).album)).toContain('trail-complete');
});

it('reads community and ai facts from the ports', async () => {
  const kit = albumKit();
  kit.community.facts = { joinedStudyRoom: true, publishedPost: true };
  kit.ai.facts = { usedResume: true, usedInterview: true };
  const { album } = await sync(kit);
  expect(unlockedIds(album)).toEqual(
    expect.arrayContaining(['in-group', 'first-post', 'resume', 'interview']),
  );
});

it('keeps a sticker unlocked after its condition stops holding', async () => {
  const kit = albumKit();
  kit.activities.addDays('u1', [
    '2026-10-10',
    '2026-10-11',
    '2026-10-12',
    '2026-10-13',
    '2026-10-14',
    '2026-10-15',
    '2026-10-16',
  ]);
  expect(unlockedIds((await sync(kit)).album)).toContain('fire-week');
  kit.activities.activities.length = 0;
  kit.activities.addDays('u1', ['2026-10-20']);
  const again = await sync(kit);
  expect(unlockedIds(again.album)).toContain('fire-week');
});

it('persists each unlock once across syncs', async () => {
  const kit = albumKit();
  await sync(kit);
  await sync(kit);
  expect(kit.unlocks.inserts).toBe(1);
  expect(kit.unlocks.rows.get('u1:welcome')?.unlockedAt).toEqual(at);
});

it('stops flagging a sticker as new after it was seen', async () => {
  const kit = albumKit();
  await sync(kit);
  await kit.database.transaction((tx) => kit.unlocks.markSeen(tx, 'u1', 'welcome', at));
  const { album } = await sync(kit);
  expect(album.stickers[0]).toMatchObject({ unlocked: true, isNew: false });
});

it('keeps the task stickers of attempts made on another trail', async () => {
  const kit = albumKit();
  await kit.database.transaction((tx) => kit.trails.enroll(tx, 'u1', 'eixo-perfil', at));
  kit.attempts.pass('u1', 'be-t1', 3);
  const ids = unlockedIds((await sync(kit)).album);
  expect(ids).toContain('first-task');
  expect(ids).toContain('first-try');
  expect(ids).not.toContain('stage-closed');
});

it('keeps the stage, mentor and trail stickers after switching trails before opening the album', async () => {
  const kit = albumKit();
  await kit.database.transaction((tx) => kit.trails.enroll(tx, 'u1', 'eixo-perfil', at));
  kit.attempts.pass('u1', 'cl-t1', 3);
  await awardStage(kit, 'cl-s1');
  await kit.database.transaction((tx) => kit.trails.enroll(tx, 'u1', 'eixo-prova', at));
  const ids = unlockedIds((await sync(kit)).album);
  expect(ids).toEqual(expect.arrayContaining(['stage-closed', 'trail-complete']));
  expect(ids).not.toContain('with-mentor');
});

it('keeps the mentor sticker when the mentor task was passed on another trail', async () => {
  const kit = albumKit();
  await kit.database.transaction((tx) => kit.trails.enroll(tx, 'u1', 'eixo-perfil', at));
  kit.attempts.pass('u1', 'be-t1', 3);
  kit.attempts.pass('u1', 'be-t2', 3);
  expect(unlockedIds((await sync(kit)).album)).toContain('with-mentor');
});

it('does not unlock the stage sticker without a stage reward', async () => {
  const kit = albumKit();
  await kit.database.transaction((tx) => kit.trails.enroll(tx, 'u1', 'eixo-prova', at));
  kit.attempts.pass('u1', 'be-t1', 3);
  expect(unlockedIds((await sync(kit)).album)).not.toContain('stage-closed');
});
