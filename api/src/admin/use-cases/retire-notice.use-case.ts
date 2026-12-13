import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { GlobalNotices } from '../../settings';
import { noticeView } from '../domain/settings-views';
import {
  noticeViewSchema,
  type NoticeVersionBody,
  type NoticeView,
} from '../dtos/admin-settings.dto';
import type { StaffActor } from '../staff-actor';

export interface RetireNoticeCommand {
  noticeId: string;
  body: NoticeVersionBody;
  idempotencyKey: string;
  actor: StaffActor;
}

@Injectable()
export class RetireNoticeUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(GlobalNotices) private readonly notices: Pick<GlobalNotices, 'retire'>,
  ) {}

  execute(command: RetireNoticeCommand): Promise<NoticeView> {
    const { noticeId, body, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/settings/notices/${noticeId}/retire`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const { before, after } = await this.notices.retire(tx, noticeId, body.version, at);
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'settings.notice_retired',
            targetType: 'notice',
            targetId: noticeId,
            before: { status: before.status, version: before.version },
            after: { status: after.status, version: after.version },
            requestId: actor.requestId,
            at,
          });
          return noticeView(after);
        },
        noticeViewSchema,
      ),
    );
  }
}
