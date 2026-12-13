export interface WeeklyXpFact {
  userId: string;
  nickname: string;
  xp: number;
  listed: boolean;
}

export interface RankingEntry {
  position: number;
  nickname: string;
  xp: number;
  isMe: boolean;
}

export interface RankingTarget {
  position: number;
  xpNeeded: number;
}

export interface RankedWeek {
  top: RankingEntry[];
  me: RankingEntry;
  target: RankingTarget | null;
}

export function rankWeekly(
  rows: readonly WeeklyXpFact[],
  me: { id: string; name: string },
  topSize: number,
): RankedWeek {
  const visible = rows.filter((row) => row.listed || row.userId === me.id);
  const withMe = visible.some((row) => row.userId === me.id)
    ? visible
    : [...visible, { userId: me.id, nickname: me.name, xp: 0, listed: true }];
  const entries = [...withMe]
    .sort((left, right) => right.xp - left.xp || left.userId.localeCompare(right.userId))
    .map((row, index) => ({
      userId: row.userId,
      entry: {
        position: index + 1,
        nickname: row.nickname,
        xp: row.xp,
        isMe: row.userId === me.id,
      },
    }));
  const mine = entries.find((item) => item.userId === me.id);
  if (!mine) throw new Error('The ranked user is always present');
  const above = entries[mine.entry.position - 2];
  return {
    top: entries.slice(0, topSize).map((item) => item.entry),
    me: mine.entry,
    target: above
      ? { position: above.entry.position, xpNeeded: above.entry.xp - mine.entry.xp + 1 }
      : null,
  };
}
