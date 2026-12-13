import { Inject, Injectable } from '@nestjs/common';
import { IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import {
  MentorTrailDecisions,
  type DecisionActor,
  type TrailDecisionOutcome,
} from '../../mentorship';
import {
  mentorTrailDetailSchema,
  type MentorTrailDecisionBody,
  type MentorTrailDetail,
} from '../dtos/admin-mentor-trail.dto';
import { MentorTrailDetails } from '../mentor-trail-details';

export interface MentorTrailDecisionCommand {
  trailId: string;
  body: MentorTrailDecisionBody;
  idempotencyKey: string;
  actor: DecisionActor;
}

@Injectable()
export class DecideMentorTrailUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(MentorTrailDecisions)
    private readonly decisions: Pick<MentorTrailDecisions, 'decideTrail' | 'deliver'>,
    @Inject(MentorTrailDetails) private readonly details: Pick<MentorTrailDetails, 'load'>,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
  ) {}

  async execute(command: MentorTrailDecisionCommand): Promise<MentorTrailDetail> {
    const { trailId, body, actor } = command;
    const outcomes: TrailDecisionOutcome[] = [];
    const detail = await this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/mentor-trails/${trailId}/decision`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const input = {
            trailId,
            decision: body.decision,
            message: body.message ?? null,
            version: body.version,
            actor,
          };
          outcomes.push(await this.decisions.decideTrail(tx, input, at));
          return this.details.load(tx, trailId, at);
        },
        mentorTrailDetailSchema,
      ),
    );
    for (const outcome of outcomes) await this.decisions.deliver(outcome);
    return detail;
  }
}
