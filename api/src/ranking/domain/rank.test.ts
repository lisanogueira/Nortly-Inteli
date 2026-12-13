import { rankWeekly } from './rank';

const me = { id: 'c', name: 'Cecília' };
const rows = [
  { userId: 'a', nickname: 'Ana', xp: 300, listed: true },
  { userId: 'b', nickname: 'Bia', xp: 200, listed: true },
  { userId: 'c', nickname: 'Cecília', xp: 100, listed: true },
];

it('positions the user and points at the person right above', () => {
  const ranked = rankWeekly(rows, me, 20);
  expect(ranked.me).toEqual({ position: 3, nickname: 'Cecília', xp: 100, isMe: true });
  expect(ranked.target).toEqual({ position: 2, xpNeeded: 101 });
  expect(ranked.top.map((entry) => [entry.position, entry.xp, entry.isMe])).toEqual([
    [1, 300, false],
    [2, 200, false],
    [3, 100, true],
  ]);
});

it('adds the user with zero xp when absent from the rows', () => {
  const ranked = rankWeekly(rows.slice(0, 2), me, 20);
  expect(ranked.me).toEqual({ position: 3, nickname: 'Cecília', xp: 0, isMe: true });
  expect(ranked.target).toEqual({ position: 2, xpNeeded: 201 });
});

it('has no target for the leader', () => {
  const ranked = rankWeekly(rows, { id: 'a', name: 'Ana' }, 20);
  expect(ranked.me.position).toBe(1);
  expect(ranked.target).toBeNull();
});

it('caps the top but still reports the user outside it', () => {
  const many = Array.from({ length: 25 }, (_, index) => ({
    userId: `u${String(index).padStart(2, '0')}`,
    nickname: `N${String(index)}`,
    xp: 1000 - index,
    listed: true,
  }));
  const ranked = rankWeekly(many, { id: 'u24', name: 'N24' }, 20);
  expect(ranked.top).toHaveLength(20);
  expect(ranked.me).toMatchObject({ position: 25, xp: 976, isMe: true });
  expect(ranked.top.some((entry) => entry.isMe)).toBe(false);
});

it('breaks ties by user id', () => {
  const tied = [
    { userId: 'z', nickname: 'Zé', xp: 50, listed: true },
    { userId: 'a', nickname: 'Ana', xp: 50, listed: true },
  ];
  const ranked = rankWeekly(tied, { id: 'z', name: 'Zé' }, 20);
  expect(ranked.top.map((entry) => entry.nickname)).toEqual(['Ana', 'Zé']);
  expect(ranked.me.position).toBe(2);
  expect(ranked.target).toEqual({ position: 1, xpNeeded: 1 });
});

it('puts the user alone on top when nobody else scored', () => {
  const ranked = rankWeekly([], me, 20);
  expect(ranked.me).toMatchObject({ position: 1, xp: 0 });
  expect(ranked.target).toBeNull();
});

describe('opt-out of the ranking', () => {
  const withOptOut = [
    { userId: 'a', nickname: 'Ana', xp: 300, listed: true },
    { userId: 'b', nickname: 'Bia', xp: 200, listed: false },
    { userId: 'c', nickname: 'Cecília', xp: 100, listed: true },
  ];

  it('removes hidden people and closes the gap in positions', () => {
    const ranked = rankWeekly(withOptOut, me, 20);
    expect(ranked.top.map((entry) => [entry.nickname, entry.position])).toEqual([
      ['Ana', 1],
      ['Cecília', 2],
    ]);
    expect(ranked.me.position).toBe(2);
    expect(ranked.target).toEqual({ position: 1, xpNeeded: 201 });
  });

  it('keeps the hidden user visible to themselves', () => {
    const ranked = rankWeekly(withOptOut, { id: 'b', name: 'Bia' }, 20);
    expect(ranked.me).toMatchObject({ position: 2, xp: 200 });
    expect(ranked.top.map((entry) => entry.nickname)).toEqual(['Ana', 'Bia', 'Cecília']);
  });
});
