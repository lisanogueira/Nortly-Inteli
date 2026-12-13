import type { Tx } from '../../database/tx';

export type XpEventKind = 'task' | 'stage' | 'bonus';

export interface XpEventRecord {
  id: string;
  userId: string;
  kind: XpEventKind;
  sourceId: string;
  title: string;
  detail: string;
  xp: number;
  occurredAt: Date;
}

export interface XpRange {
  start: Date;
  end: Date;
}

export interface XpEventRepository {
  insertIfAbsent(tx: Tx, event: XpEventRecord): Promise<boolean>;
  sumsFor(tx: Tx, userIds: readonly string[], range?: XpRange): Promise<Map<string, number>>;
  recent(tx: Tx, userId: string, limit: number): Promise<XpEventRecord[]>;
  hasKind(tx: Tx, userId: string, kind: XpEventKind): Promise<boolean>;
  bonusDays(tx: Tx, userId: string): Promise<string[]>;
}

export const XP_EVENT_REPOSITORY = Symbol('XP_EVENT_REPOSITORY');
