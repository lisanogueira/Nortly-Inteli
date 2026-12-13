import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { GlobalNotices } from '../../settings';
import { noticeView } from '../domain/settings-views';
import {
  noticeViewSchema,
  type NoticeUpdateBody,
  type NoticeView,
} from '../dtos/admin-settings.dto';
import type { StaffActor } from '../staff-actor';

export interface UpdateNoticeCommand {
  noticeId: string;
  body: NoticeUpdateBody;
  idempotencyKey: string;
  actor: StaffActor;
}

@Injectable()
export class UpdateNoticeUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(GlobalNotices) private readonly notices: Pick<GlobalNotices, 'update'>,
  ) {}

  execute(command: UpdateNoticeCommand): Promise<NoticeView> {
    const { noticeId, body, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `PUT /admin/settings/notices/${noticeId}`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const { before, after } = await this.notices.update(tx, noticeId, {
            title: body.title,
            text: body.text,
            expectedVersion: body.version,
          });
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'settings.notice_updated',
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
