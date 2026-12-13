import { Inject, Injectable } from '@nestjs/common';
import { invalidCursor } from '../common/cursor';
import { newId } from '../common/ids';
import type { Tx } from '../database/tx';
import { decodeAuditCursor, encodeAuditCursor } from './domain/audit-cursor';
import {
  AUDIT_REPOSITORY,
  type AuditEvent,
  type AuditFilter,
  type AuditRepository,
  type AuditSnapshot,
} from './interfaces/audit.repository';

export interface AuditEntry {
  actorId: string | null;
  actorRole: string | null;
  action: string;
  targetType: string;
  targetId: string;
  reason?: string | null;
  before?: AuditSnapshot | null;
  after?: AuditSnapshot | null;
  requestId: string | null;
  at: Date;
}

export interface AuditPageRequest {
  cursor: string | null;
  limit: number;
}

export interface AuditPage {
  items: AuditEvent[];
  nextCursor: string | null;
}

@Injectable()
export class AuditTrail {
  constructor(@Inject(AUDIT_REPOSITORY) private readonly events: AuditRepository) {}

  async record(tx: Tx, entry: AuditEntry): Promise<AuditEvent> {
    const event: AuditEvent = {
      id: newId(),
      actorId: entry.actorId,
      actorRole: entry.actorRole,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      reason: entry.reason ?? null,
      before: entry.before ?? null,
      after: entry.after ?? null,
      requestId: entry.requestId,
      at: entry.at,
    };
    await this.events.insert(tx, event);
    return event;
  }

  count(tx: Tx, filter: AuditFilter): Promise<number> {
    return this.events.count(tx, filter);
  }

  async list(tx: Tx, filter: AuditFilter, page: AuditPageRequest): Promise<AuditPage> {
    const after = page.cursor === null ? null : decodeAuditCursor(page.cursor);
    if (page.cursor !== null && after === null) throw invalidCursor();
    const rows = await this.events.list(tx, filter, after, page.limit + 1);
    const items = rows.slice(0, page.limit);
    const last = items.at(-1);
    const nextCursor =
      rows.length > page.limit && last ? encodeAuditCursor({ at: last.at, id: last.id }) : null;
    return { items, nextCursor };
  }
}
