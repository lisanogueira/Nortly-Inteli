import { caseListItemView } from './case-views';

it('maps the facts to the list item with ISO dates', () => {
  expect(
    caseListItemView(
      {
        id: 'c1',
        targetType: 'post',
        status: 'open',
        resolution: null,
        reportCount: 3,
        openedAt: new Date('2026-10-26T15:00:00Z'),
        dueAt: new Date('2026-10-28T15:00:00Z'),
        version: 1,
      },
      'spam',
    ),
  ).toEqual({
    id: 'c1',
    targetType: 'post',
    status: 'open',
    resolution: null,
    reportCount: 3,
    topReason: 'spam',
    openedAt: '2026-10-26T15:00:00.000Z',
    dueAt: '2026-10-28T15:00:00.000Z',
    version: 1,
  });
});
