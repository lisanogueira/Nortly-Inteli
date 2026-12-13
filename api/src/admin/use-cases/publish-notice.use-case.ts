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

export interface PublishNoticeCommand {
  noticeId: string;
  body: NoticeVersionBody;
  idempotencyKey: string;
  actor: StaffActor;
}

@Injectable()
export class PublishNoticeUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(GlobalNotices) private readonly notices: Pick<GlobalNotices, 'publish'>,
  ) {}

  execute(command: PublishNoticeCommand): Promise<NoticeView> {
    const { noticeId, body, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/settings/notices/${noticeId}/publish`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const { notice, retired } = await this.notices.publish(tx, noticeId, body.version, at);
          if (retired) {
            await this.audit.record(tx, {
              actorId: actor.id,
              actorRole: actor.role,
              action: 'settings.notice_retired',
              targetType: 'notice',
              targetId: retired.id,
              before: { status: 'published', version: retired.version - 1 },
              after: { status: retired.status, version: retired.version, replacedBy: notice.id },
              requestId: actor.requestId,
              at,
            });
          }
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'settings.notice_published',
            targetType: 'notice',
            targetId: notice.id,
            before: { status: 'draft', version: body.version },
            after: { status: notice.status, version: notice.version },
            requestId: actor.requestId,
            at,
          });
          return noticeView(notice);
        },
        noticeViewSchema,
      ),
    );
  }
}
