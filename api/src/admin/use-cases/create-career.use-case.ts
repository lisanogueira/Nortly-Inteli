import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import {
  CATALOG_ADMIN_REPOSITORY,
  CatalogDrafts,
  type CatalogAdminRepository,
} from '../../content';
import { DatabaseService } from '../../database/database.service';
import type { DecisionActor } from '../../mentorship';
import { careerAdminItemView } from '../domain/catalog-views';
import {
  careerAdminItemSchema,
  type CareerAdminItem,
  type CreateCareerBody,
} from '../dtos/admin-catalog.dto';

export interface CreateCareerCommand {
  body: CreateCareerBody;
  idempotencyKey: string;
  actor: DecisionActor;
}

@Injectable()
export class CreateCareerUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(CatalogDrafts) private readonly drafts: Pick<CatalogDrafts, 'createCareer'>,
    @Inject(CATALOG_ADMIN_REPOSITORY)
    private readonly catalog: Pick<CatalogAdminRepository, 'findCareer'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
  ) {}

  execute(command: CreateCareerCommand): Promise<CareerAdminItem> {
    const { body, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: 'POST /admin/catalog/careers',
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const { careerId, draft } = await this.drafts.createCareer(tx, {
            name: body.name,
            actorId: actor.id,
            at,
          });
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'catalog.career_created',
            targetType: 'career',
            targetId: careerId,
            reason: null,
            before: null,
            after: { name: body.name, draftId: draft.id },
            requestId: actor.requestId,
            at,
          });
          const career = await this.catalog.findCareer(tx, careerId);
          if (!career) throw new Error('created career not found');
          return careerAdminItemView(career);
        },
        careerAdminItemSchema,
      ),
    );
  }
}
