import type { Tx } from '../../database/tx';

export interface WeeklyXpRow {
  userId: string;
  nickname: string;
  xp: number;
  listed: boolean;
}

export interface WeekWindow {
  start: Date;
  end: Date;
}

export interface WeeklyXpRepository {
  totals(tx: Tx, range: WeekWindow): Promise<WeeklyXpRow[]>;
}

export const WEEKLY_XP_REPOSITORY = Symbol('WEEKLY_XP_REPOSITORY');
