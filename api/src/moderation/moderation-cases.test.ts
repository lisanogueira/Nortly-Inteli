import { moderationKit, reportOf } from '../../test/moderation-setup';

const opened = new Date('2026-10-26T15:00:00Z');

async function open(kit: ReturnType<typeof moderationKit>, input = reportOf(), at = opened) {
  return kit.database.transaction((tx) => kit.moderation.open(tx, input, at));
}

it('groups three reports of the same target into one case with the first deadline', async () => {
  const kit = moderationKit();
  await open(kit, reportOf({ reason: 'spam' }));
  await open(kit, reportOf({ reason: 'spam' }), new Date('2026-10-26T18:00:00Z'));
  const third = await open(
    kit,
    reportOf({ reason: 'offensive' }),
    new Date('2026-10-27T09:00:00Z'),
  );
  expect(kit.repository.cases).toHaveLength(1);
  expect(third.reportCount).toBe(3);
  expect(third.reasons).toMatchObject({ spam: 2, offensive: 1 });
  expect(third.dueAt).toEqual(new Date('2026-10-28T15:00:00Z'));
  expect(third.openedAt).toEqual(opened);
});

it('opens a new case for the same target after the previous one is resolved', async () => {
  const kit = moderationKit();
  const first = await open(kit);
  await kit.database.transaction((tx) =>
    kit.decisions.decide(
      tx,
      {
        caseId: first.id,
        version: 1,
        action: 'ignore',
        resolution: 'ignored',
        reason: 'Sem infração',
        actorId: 'staff-1',
        sanctionId: null,
      },
      opened,
    ),
  );
  const second = await open(kit);
  expect(second.id).not.toBe(first.id);
  expect(kit.repository.cases).toHaveLength(2);
});

it('keeps cases of different targets apart', async () => {
  const kit = moderationKit();
  await open(kit);
  await open(kit, reportOf({ target: { type: 'reply', id: 'post-1' } }));
  expect(kit.repository.cases).toHaveLength(2);
});

it('clips the stored excerpt to 1000 characters', async () => {
  const kit = moderationKit();
  const long = reportOf({
    evidence: { excerpt: 'x'.repeat(1500), createdAt: null, authorName: null, context: null },
  });
  const record = await open(kit, long);
  expect(record.evidence?.excerpt).toHaveLength(1000);
});

it('forgets the evidence and the author of every case of that author', async () => {
  const kit = moderationKit();
  await open(kit);
  await open(kit, reportOf({ target: { type: 'post', id: 'post-2' }, authorId: 'author-2' }));
  await kit.database.transaction((tx) => kit.moderation.forgetAuthor(tx, 'author-1'));
  expect(kit.repository.cases[0]).toMatchObject({ authorId: null, evidence: null });
  expect(kit.repository.cases[1]?.authorId).toBe('author-2');
  expect(kit.repository.cases[1]?.evidence).not.toBeNull();
});

it('purges the evidence of cases resolved more than 30 days ago only', async () => {
  const kit = moderationKit();
  const old = await open(kit);
  const recent = await open(kit, reportOf({ target: { type: 'post', id: 'post-2' } }));
  const pending = await open(kit, reportOf({ target: { type: 'post', id: 'post-3' } }));
  const decide = (id: string, at: Date) =>
    kit.database.transaction((tx) =>
      kit.decisions.decide(
        tx,
        {
          caseId: id,
          version: 1,
          action: 'ignore',
          resolution: 'ignored',
          reason: 'Sem infração',
          actorId: 'staff-1',
          sanctionId: null,
        },
        at,
      ),
    );
  await decide(old.id, new Date('2026-09-20T12:00:00Z'));
  await decide(recent.id, new Date('2026-10-20T12:00:00Z'));
  const purged = await kit.database.transaction((tx) =>
    kit.moderation.purgeEvidence(tx, new Date('2026-10-26T15:00:00Z')),
  );
  const byId = (id: string) => kit.repository.cases.find((row) => row.id === id);
  expect(purged).toBe(1);
  expect(byId(old.id)?.evidence).toBeNull();
  expect(byId(recent.id)?.evidence).not.toBeNull();
  expect(byId(pending.id)?.evidence).not.toBeNull();
});

it('lists open cases by due date and pages with a cursor tied to the filter', async () => {
  const kit = moderationKit();
  for (const [index, hour] of [3, 1, 2].entries()) {
    await open(
      kit,
      reportOf({ target: { type: 'post', id: `post-${index}` } }),
      new Date(`2026-10-26T0${hour}:00:00Z`),
    );
  }
  const request = { status: 'open' as const, targetType: null, overdue: false, limit: 2 };
  const first = await kit.database.transaction((tx) =>
    kit.moderation.list(tx, { ...request, cursor: null }, opened),
  );
  expect(first.items.map((row) => row.targetId)).toEqual(['post-1', 'post-2']);
  const second = await kit.database.transaction((tx) =>
    kit.moderation.list(tx, { ...request, cursor: first.nextCursor }, opened),
  );
  expect(second.items.map((row) => row.targetId)).toEqual(['post-0']);
  expect(second.nextCursor).toBeNull();
  await expect(
    kit.database.transaction((tx) =>
      kit.moderation.list(tx, { ...request, status: 'resolved', cursor: first.nextCursor }, opened),
    ),
  ).rejects.toMatchObject({ code: 'invalid_query' });
});

it('filters overdue open cases by the given instant', async () => {
  const kit = moderationKit();
  await open(kit, reportOf(), new Date('2026-10-20T00:00:00Z'));
  await open(kit, reportOf({ target: { type: 'post', id: 'post-2' } }), opened);
  const page = await kit.database.transaction((tx) =>
    kit.moderation.list(
      tx,
      { status: null, targetType: null, overdue: true, cursor: null, limit: 10 },
      opened,
    ),
  );
  expect(page.items.map((row) => row.targetId)).toEqual(['post-1']);
});

it('counts the other cases of the same author', async () => {
  const kit = moderationKit();
  const first = await open(kit);
  await open(kit, reportOf({ target: { type: 'post', id: 'post-2' } }));
  await expect(
    kit.database.transaction((tx) => kit.moderation.previousCases(tx, first)),
  ).resolves.toBe(1);
});

it('rejects a case that does not exist', async () => {
  const kit = moderationKit();
  await expect(
    kit.database.transaction((tx) => kit.moderation.require(tx, 'missing')),
  ).rejects.toMatchObject({ status: 404, code: 'case_not_found' });
});
