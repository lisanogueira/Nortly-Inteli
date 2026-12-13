import { Inject, Injectable } from '@nestjs/common';
import { IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { ConflictError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { CatalogDrafts } from '../../content';
import { DatabaseService } from '../../database/database.service';
import {
  MentorTrailDecisions,
  type DecisionActor,
  type TrailDecisionOutcome,
} from '../../mentorship';
import {
  mentorTrailDetailSchema,
  type MentorTrailDetail,
  type MentorTrailUndoBody,
} from '../dtos/admin-mentor-trail.dto';
import { MentorTrailDetails } from '../mentor-trail-details';

export interface MentorTrailUndoCommand {
  trailId: string;
  body: MentorTrailUndoBody;
  idempotencyKey: string;
  actor: DecisionActor;
}

@Injectable()
export class UndoMentorTrailDecisionUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(MentorTrailDecisions)
    private readonly decisions: Pick<MentorTrailDecisions, 'undoTrail' | 'deliver'>,
    @Inject(CatalogDrafts) private readonly drafts: Pick<CatalogDrafts, 'findByTrail'>,
    @Inject(MentorTrailDetails) private readonly details: Pick<MentorTrailDetails, 'load'>,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
  ) {}

  async execute(command: MentorTrailUndoCommand): Promise<MentorTrailDetail> {
    const { trailId, body, actor } = command;
    const outcomes: TrailDecisionOutcome[] = [];
    const detail = await this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/mentor-trails/${trailId}/decision/undo`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          if (await this.drafts.findByTrail(tx, trailId)) {
            throw new ConflictError(
              'undo_not_applicable',
              'The proposal was already converted into a draft',
            );
          }
          const at = this.clock.now();
          const undo = { trailId, decisionId: body.decisionId, version: body.version, actor };
          outcomes.push(await this.decisions.undoTrail(tx, undo, at));
          return this.details.load(tx, trailId, at);
        },
        mentorTrailDetailSchema,
      ),
    );
    for (const outcome of outcomes) await this.decisions.deliver(outcome);
    return detail;
  }
}
