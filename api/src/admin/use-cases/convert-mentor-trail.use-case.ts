import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail, IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { AppError, ConflictError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { CatalogDrafts } from '../../content';
import { DatabaseService } from '../../database/database.service';
import { MentorTrailDecisions, type DecisionActor } from '../../mentorship';
import { CatalogViews } from '../catalog-views';
import { catalogDraftViewSchema, type CatalogDraftView } from '../dtos/admin-catalog.dto';
import type { ConvertTrailBody } from '../dtos/admin-mentor-trail.dto';

export interface ConvertMentorTrailCommand {
  trailId: string;
  body: ConvertTrailBody;
  idempotencyKey: string;
  actor: DecisionActor;
}

@Injectable()
export class ConvertMentorTrailUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(MentorTrailDecisions) private readonly trails: Pick<MentorTrailDecisions, 'trail'>,
    @Inject(CatalogDrafts)
    private readonly drafts: Pick<CatalogDrafts, 'createFromTrail' | 'findByTrail' | 'lockTrail'>,
    @Inject(CatalogViews) private readonly views: Pick<CatalogViews, 'draft'>,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
  ) {}

  execute(command: ConvertMentorTrailCommand): Promise<CatalogDraftView> {
    const { trailId, body, actor } = command;
    return this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/mentor-trails/${trailId}/draft`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          await this.drafts.lockTrail(tx, trailId);
          const trail = await this.trails.trail(tx, trailId);
          const existing = await this.drafts.findByTrail(tx, trailId);
          if (existing) {
            throw new AppError(409, 'already_converted', 'The proposal was already converted', {
              draftId: existing.id,
            });
          }
          if (trail.version !== body.version) {
            throw new AppError(409, 'stale_version', 'The proposal changed since it was loaded', {
              currentVersion: trail.version,
              status: trail.status,
            });
          }
          if (trail.status !== 'approved') {
            throw new ConflictError(
              'trail_not_approved',
              'Only approved proposals can be converted',
            );
          }
          const at = this.clock.now();
          const draft = await this.drafts.createFromTrail(tx, {
            careerId: trail.careerId,
            trailId,
            steps: trail.steps,
            actorId: actor.id,
            at,
          });
          await this.audit.record(tx, {
            actorId: actor.id,
            actorRole: actor.role,
            action: 'catalog.draft_created',
            targetType: 'catalog_draft',
            targetId: draft.id,
            reason: null,
            before: null,
            after: {
              careerId: trail.careerId,
              basedOnRevisionId: draft.basedOnRevisionId,
              sourceMentorTrailId: trailId,
            },
            requestId: actor.requestId,
            at,
          });
          return this.views.draft(tx, draft);
        },
        catalogDraftViewSchema,
      ),
    );
  }
}
