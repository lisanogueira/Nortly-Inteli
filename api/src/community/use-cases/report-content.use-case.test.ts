import { communityKit } from '../../../test/community-setup';

it('records a report once per target', async () => {
  const kit = communityKit();
  kit.reports.addTarget('post', 'p1');
  await kit.reportContent.execute('ana', { targetType: 'post', targetId: 'p1', reason: 'spam' });
  await kit.reportContent.execute('ana', { targetType: 'post', targetId: 'p1', reason: 'other' });
  expect(kit.reports.reports).toHaveLength(1);
  expect(kit.reports.reports[0]).toMatchObject({
    reporterId: 'ana',
    targetType: 'post',
    targetId: 'p1',
    reason: 'spam',
  });
});

it('answers not found for an unknown target', async () => {
  const kit = communityKit();
  await expect(
    kit.reportContent.execute('ana', { targetType: 'post', targetId: 'ghost', reason: 'spam' }),
  ).rejects.toMatchObject({ code: 'target_not_found' });
});

it('opens a case with the evidence of the reported content', async () => {
  const kit = communityKit();
  kit.reports.addTarget('post', 'p1', {
    authorId: 'bia',
    authorName: 'Bia',
    excerpt: 'Texto ofensivo',
    context: 'duvida',
  });
  await kit.reportContent.execute('ana', {
    targetType: 'post',
    targetId: 'p1',
    reason: 'offensive',
  });
  expect(kit.cases.repository.cases).toHaveLength(1);
  expect(kit.cases.repository.cases[0]).toMatchObject({
    targetType: 'post',
    targetId: 'p1',
    authorId: 'bia',
    status: 'open',
    reportCount: 1,
    evidence: {
      excerpt: 'Texto ofensivo',
      authorName: 'Bia',
      context: 'duvida',
      createdAt: '2026-10-20T12:00:00.000Z',
    },
  });
});

it('adds new reporters to the open case and ignores a repeated reporter', async () => {
  const kit = communityKit();
  kit.reports.addTarget('post', 'p1');
  const report = { targetType: 'post' as const, targetId: 'p1', reason: 'spam' as const };
  await kit.reportContent.execute('ana', report);
  await kit.reportContent.execute('ana', report);
  await kit.reportContent.execute('bia', { ...report, reason: 'other' });
  expect(kit.cases.repository.cases).toHaveLength(1);
  expect(kit.cases.repository.cases[0]).toMatchObject({
    reportCount: 2,
    reasons: { spam: 1, other: 1 },
  });
});

it('opens no case for an unknown target', async () => {
  const kit = communityKit();
  await expect(
    kit.reportContent.execute('ana', { targetType: 'room', targetId: 'ghost', reason: 'spam' }),
  ).rejects.toMatchObject({ code: 'target_not_found' });
  expect(kit.cases.repository.cases).toEqual([]);
});
