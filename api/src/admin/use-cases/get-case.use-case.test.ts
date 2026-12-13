import { adminCasesKit } from '../../../test/admin-cases-setup';
import { reportOf } from '../../../test/moderation-setup';
import { GetCaseUseCase } from './get-case.use-case';

async function setup() {
  const kit = adminCasesKit();
  await kit.addActor();
  const open = (overrides = {}, at = kit.clock.now()) =>
    kit.database.transaction((tx) => kit.cases.moderation.open(tx, reportOf(overrides), at));
  return { ...kit, open, useCase: new GetCaseUseCase(kit.database, kit.clock, kit.details) };
}

it('shows the aggregated reasons, the target evidence and the author history', async () => {
  const { open, useCase } = await setup();
  const first = await open({ reason: 'spam' });
  await open({ reason: 'offensive' });
  await open({ reason: 'spam' });
  const detail = await useCase.execute(first.id);
  expect(detail).toMatchObject({
    id: first.id,
    targetType: 'post',
    status: 'open',
    reportCount: 3,
    topReason: 'spam',
    reasons: { spam: 2, offensive: 1, misinformation: 0, inappropriate: 0, other: 0 },
    target: {
      available: true,
      excerpt: 'Texto denunciado',
      createdAt: '2026-10-26T10:00:00.000Z',
      author: { id: 'author-1', name: 'Autora' },
      context: null,
    },
    authorHistory: { previousCases: 0, activeSanction: null },
    decisions: [],
    allowedActions: ['ignore', 'remove', 'suspend'],
    undo: null,
  });
});

it('never carries a reporter id', async () => {
  const { open, useCase } = await setup();
  const record = await open();
  const serialized = JSON.stringify(await useCase.execute(record.id));
  expect(serialized).not.toMatch(/reporter/i);
});

it('counts the earlier cases of the author and shows the active sanction', async () => {
  const { open, useCase, access, clock } = await setup();
  await open({ target: { type: 'post', id: 'older' } });
  const record = await open();
  access.sanctions.addUser('author-1');
  await access.access.suspend(
    access.tx,
    {
      userId: 'author-1',
      reason: 'Conteúdo ofensivo',
      caseId: null,
      actorId: 's',
      expectedVersion: null,
      days: 7,
    },
    clock.now(),
  );
  const detail = await useCase.execute(record.id);
  expect(detail.authorHistory.previousCases).toBe(1);
  expect(detail.authorHistory.activeSanction).toMatchObject({ kind: 'suspension' });
});

it('shows the target as unavailable once the author is forgotten', async () => {
  const { open, useCase, cases } = await setup();
  const record = await open();
  await cases.database.transaction((tx) => cases.moderation.forgetAuthor(tx, 'author-1'));
  const detail = await useCase.execute(record.id);
  expect(detail.target).toEqual({
    available: false,
    excerpt: null,
    createdAt: null,
    author: null,
    context: null,
  });
  expect(detail.allowedActions).toEqual(['ignore']);
});

it('answers 404 for an unknown case', async () => {
  const { useCase } = await setup();
  await expect(useCase.execute('ghost')).rejects.toMatchObject({
    status: 404,
    code: 'case_not_found',
  });
});
