export interface AuditEventView {
  id: string;
  at: string;
  action: string;
  actor: { id: string; name: string; role: 'founder' | 'reviewer' | null } | null;
  target: { type: string; id: string; label: string | null };
  reason: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
}

export interface AuditPage {
  items: AuditEventView[];
  nextCursor: string | null;
}

export interface AuditFilters {
  action: string;
  targetType: string;
  from: string;
  to: string;
}
