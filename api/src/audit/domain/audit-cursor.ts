import { z } from 'zod';
import { cursorId, cursorInstant, encodeCursor, parseCursor } from '../../common/cursor';

export interface AuditCursorValue {
  at: Date;
  id: string;
}

const auditCursorSchema = z.tuple([cursorInstant, cursorId]);

export function encodeAuditCursor(cursor: AuditCursorValue): string {
  return encodeCursor([cursor.at.toISOString(), cursor.id]);
}

export function decodeAuditCursor(raw: string): AuditCursorValue | null {
  const parsed = parseCursor(raw, auditCursorSchema);
  return parsed ? { at: parsed[0], id: parsed[1] } : null;
}
