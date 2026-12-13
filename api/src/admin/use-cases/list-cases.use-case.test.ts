import { moderationKit, reportOf } from '../../../test/moderation-setup';
import { ListCasesUseCase } from './list-cases.use-case';

function setup() {
  const kit = moderationKit();
  return { ...kit, useCase: new ListCasesUseCase(kit.database, kit.clock, kit.moderation) };
}

function open(kit: ReturnType<typeof setup>, id: string, at: Date, reason = 'spam' as const) {
  return kit.database.transaction((tx) =>
    kit.moderation.open(tx, reportOf({ target: { type: 'post', id }, reason }), at),
  );
}

const noFilter = { overdue: false, limit: 20 };

it('lists open cases by due date with the deadline of the first report', async () => {
  const kit = setup();
  await open(kit, 'late', new Date('2026-10-26T10:00:00Z'));
  await open(kit, 'early', new Date('2026-10-25T10:00:00Z'));
  const page = await kit.useCase.execute({ ...noFilter, status: 'open' });
  expect(page.items.map((item) => item.id)).toHaveLength(2);
  expect(page.items.map((item) => item.dueAt)).toEqual([
    '2026-10-27T10:00:00.000Z',
    '2026-10-28T10:00:00.000Z',
  ]);
  expect(page.items[0]).toMatchObject({
    targetType: 'post',
    status: 'open',
    resolution: null,
    reportCount: 1,
    topReason: 'spam',
    version: 1,
  });
});

it('shows the most reported reason and never the reporters', async () => {
  const kit = setup();
  await open(kit, 'p1', new Date('2026-10-26T10:00:00Z'), 'spam');
  await kit.database.transaction((tx) =>
    kit.moderation.open(tx, reportOf({ reason: 'offensive' }), new Date()),
  );
  await open(kit, 'p1', new Date('2026-10-26T11:00:00Z'), 'spam');
  const page = await kit.useCase.execute(noFilter);
  expect(page.items.find((item) => item.reportCount === 2)?.topReason).toBe('spam');
  expect(Object.keys(page.items[0] ?? {})).not.toContain('reporters');
});

it('filters overdue cases against the clock', async () => {
  const kit = setup();
  await open(kit, 'old', new Date('2026-10-20T10:00:00Z'));
  await open(kit, 'new', new Date('2026-10-26T10:00:00Z'));
  const page = await kit.useCase.execute({ ...noFilter, overdue: true });
  expect(page.items).toHaveLength(1);
  expect(page.items[0]?.dueAt).toBe('2026-10-22T10:00:00.000Z');
});

it('filters by target type and pages with the cursor', async () => {
  const kit = setup();
  await open(kit, 'a', new Date('2026-10-26T01:00:00Z'));
  await open(kit, 'b', new Date('2026-10-26T02:00:00Z'));
  await kit.database.transaction((tx) =>
    kit.moderation.open(tx, reportOf({ target: { type: 'reply', id: 'r1' } }), new Date()),
  );
  const first = await kit.useCase.execute({ ...noFilter, targetType: 'post', limit: 1 });
  expect(first.items).toHaveLength(1);
  const second = await kit.useCase.execute({
    ...noFilter,
    targetType: 'post',
    limit: 1,
    cursor: first.nextCursor ?? '',
  });
  expect(second.items).toHaveLength(1);
  expect(second.items[0]?.id).not.toBe(first.items[0]?.id);
  expect(second.nextCursor).toBeNull();
});

it('rejects a cursor from another filter', async () => {
  const kit = setup();
  await open(kit, 'a', new Date('2026-10-26T01:00:00Z'));
  await open(kit, 'b', new Date('2026-10-26T02:00:00Z'));
  const first = await kit.useCase.execute({ ...noFilter, status: 'open', limit: 1 });
  await expect(
    kit.useCase.execute({ ...noFilter, status: 'resolved', cursor: first.nextCursor ?? '' }),
  ).rejects.toMatchObject({ status: 422, code: 'invalid_query' });
});
