import { Inject, Injectable } from '@nestjs/common';
import { newId } from '../common/ids';
import { weekRange } from '../common/sao-paulo-time';
import type { Tx } from '../database/tx';
import { levelFor, type LevelInfo } from './domain/level';
import {
  XP_EVENT_REPOSITORY,
  type XpEventKind,
  type XpEventRepository,
} from './interfaces/xp-event.repository';

export interface XpAward {
  kind: XpEventKind;
  sourceId: string;
  title: string;
  detail: string;
  xp: number;
  occurredAt: Date;
}

export interface XpTotals {
  total: number;
  weekly: number;
  level: LevelInfo;
}

function totalsOf(total: number, weekly: number): XpTotals {
  return { total, weekly, level: levelFor(total) };
}

@Injectable()
export class XpLedger {
  constructor(@Inject(XP_EVENT_REPOSITORY) private readonly events: XpEventRepository) {}

  award(tx: Tx, userId: string, award: XpAward): Promise<boolean> {
    return this.events.insertIfAbsent(tx, { id: newId(), userId, ...award });
  }

  hasAwarded(tx: Tx, userId: string, kind: XpEventKind): Promise<boolean> {
    return this.events.hasKind(tx, userId, kind);
  }

  async totals(tx: Tx, userId: string, at: Date): Promise<XpTotals> {
    const totals = await this.totalsFor(tx, [userId], at);
    return totals.get(userId) ?? totalsOf(0, 0);
  }

  async totalsFor(tx: Tx, userIds: readonly string[], at: Date): Promise<Map<string, XpTotals>> {
    const totals = await this.events.sumsFor(tx, userIds);
    const weeklies = await this.events.sumsFor(tx, userIds, weekRange(at));
    return new Map(userIds.map((id) => [id, totalsOf(totals.get(id) ?? 0, weeklies.get(id) ?? 0)]));
  }
}
