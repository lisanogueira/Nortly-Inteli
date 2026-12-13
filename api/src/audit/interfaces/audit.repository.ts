import type { JsonValue } from '../../common/json';
import type { Tx } from '../../database/tx';

export type AuditSnapshot = Record<string, JsonValue>;

export interface AuditEvent {
  id: string;
  actorId: string | null;
  actorRole: string | null;
  action: string;
  targetType: string;
  targetId: string;
  reason: string | null;
  before: AuditSnapshot | null;
  after: AuditSnapshot | null;
  requestId: string | null;
  at: Date;
}

export interface AuditFilter {
  actorId?: string;
  action?: string;
  actions?: readonly string[];
  actionPrefixes?: readonly string[];
  targetType?: string;
  targetId?: string;
  from?: Date;
  to?: Date;
}

export interface AuditCursor {
  at: Date;
  id: string;
}

export interface AuditRepository {
  insert(tx: Tx, event: AuditEvent): Promise<void>;
  list(
    tx: Tx,
    filter: AuditFilter,
    after: AuditCursor | null,
    limit: number,
  ): Promise<AuditEvent[]>;
  count(tx: Tx, filter: AuditFilter): Promise<number>;
  deleteBefore(tx: Tx, cutoff: Date): Promise<number>;
}

export const AUDIT_REPOSITORY = Symbol('AUDIT_REPOSITORY');
