import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { Partners, type PartnerRecord } from '../../content';
import { DatabaseService } from '../../database/database.service';
import { partnerView } from '../domain/settings-views';
import {
  partnerViewSchema,
  type PartnerUpdateBody,
  type PartnerView,
} from '../dtos/admin-settings.dto';
import type { StaffActor } from '../staff-actor';

export interface UpdatePartnerCommand {
  partnerId: string;
  body: PartnerUpdateBody;
  idempotencyKey: string;
  actor: StaffActor;
}

function snapshot(partner: PartnerRecord) {
  return {
    name: partner.name,
    url: partner.url,
    active: partner.active,
    version: partner.version,
  };
}

@Injectable()
export class UpdatePartnerUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(Partners) private readonly partners: Pick<Partners, 'update'>,
  ) {}

  execute(command: UpdatePartnerCommand): Promise<PartnerView> {
    const { partnerId, body, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `PUT /admin/settings/partners/${partnerId}`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const { before, after } = await this.partners.update(
            tx,
            partnerId,
            {
              name: body.name,
              url: body.url,
              active: body.active,
              expectedVersion: body.version,
            },
            at,
          );
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'settings.partner_updated',
            targetType: 'partner',
            targetId: partnerId,
            before: snapshot(before),
            after: snapshot(after),
            requestId: actor.requestId,
            at,
          });
          return partnerView(after);
        },
        partnerViewSchema,
      ),
    );
  }
}
