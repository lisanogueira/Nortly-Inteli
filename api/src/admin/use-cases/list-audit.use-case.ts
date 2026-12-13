import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, type AuditEvent, type AuditFilter } from '../../audit';
import { staffRoles, type StaffRole } from '../../common/staff-principal';
import { DatabaseService } from '../../database/database.service';
import {
  STAFF_MEMBER_REPOSITORY,
  type StaffMemberRecord,
  type StaffMemberRepository,
} from '../../staff';
import type { AuditEventView, AuditList, AuditListQuery } from '../dtos/admin-audit.dto';

function auditFilter(query: AuditListQuery): AuditFilter {
  return {
    ...(query.actorId === undefined ? {} : { actorId: query.actorId }),
    ...(query.action === undefined ? {} : { action: query.action }),
    ...(query.targetType === undefined ? {} : { targetType: query.targetType }),
    ...(query.targetId === undefined ? {} : { targetId: query.targetId }),
    ...(query.from === undefined ? {} : { from: query.from }),
    ...(query.to === undefined ? {} : { to: query.to }),
  };
}

function knownRole(role: string | null): StaffRole | null {
  return staffRoles.find((candidate) => candidate === role) ?? null;
}

function eventView(
  event: AuditEvent,
  members: ReadonlyMap<string, StaffMemberRecord>,
): AuditEventView {
  const member = event.actorId === null ? undefined : members.get(event.actorId);
  return {
    id: event.id,
    at: event.at.toISOString(),
    action: event.action,
    actor:
      event.actorId === null
        ? null
        : {
            id: event.actorId,
            name: member?.name ?? null,
            role: knownRole(event.actorRole) ?? member?.role ?? null,
          },
    target: { type: event.targetType, id: event.targetId, label: null },
    reason: event.reason,
    before: event.before,
    after: event.after,
  };
}

@Injectable()
export class ListAuditUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(AuditTrail) private readonly auditTrail: Pick<AuditTrail, 'list'>,
    @Inject(STAFF_MEMBER_REPOSITORY)
    private readonly members: Pick<StaffMemberRepository, 'findByIds'>,
  ) {}

  execute(query: AuditListQuery): Promise<AuditList> {
    return this.database.transaction(async (tx) => {
      const page = await this.auditTrail.list(tx, auditFilter(query), {
        cursor: query.cursor ?? null,
        limit: query.limit,
      });
      const actorIds = page.items.flatMap((event) =>
        event.actorId === null ? [] : [event.actorId],
      );
      const members = await this.members.findByIds(tx, [...new Set(actorIds)]);
      const byId = new Map(members.map((member) => [member.id, member]));
      return {
        items: page.items.map((event) => eventView(event, byId)),
        nextCursor: page.nextCursor,
      };
    });
  }
}
