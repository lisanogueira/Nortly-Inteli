import { Inject, Injectable } from '@nestjs/common';
import { IdempotencyLedger, idempotencyPayloadHash } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { MentorshipDecisions, type DecisionActor, type DecisionOutcome } from '../../mentorship';
import {
  mentorshipDetailSchema,
  type MentorshipDetail,
  type MentorshipUndoBody,
} from '../dtos/admin-mentorship.dto';
import { MentorshipDetails } from '../mentorship-details';

export interface MentorshipUndoCommand {
  userId: string;
  body: MentorshipUndoBody;
  idempotencyKey: string;
  actor: DecisionActor;
}

@Injectable()
export class UndoMentorshipDecisionUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(MentorshipDecisions)
    private readonly decisions: Pick<MentorshipDecisions, 'undoApplication' | 'deliver'>,
    @Inject(MentorshipDetails) private readonly details: Pick<MentorshipDetails, 'load'>,
    @Inject(IdempotencyLedger) private readonly ledger: Pick<IdempotencyLedger, 'run'>,
  ) {}

  async execute(command: MentorshipUndoCommand): Promise<MentorshipDetail> {
    const { userId, body, actor } = command;
    const outcomes: DecisionOutcome[] = [];
    const detail = await this.database.transaction((tx) =>
      this.ledger.run(
        tx,
        {
          memberId: actor.id,
          key: command.idempotencyKey,
          scope: `POST /admin/mentorships/${userId}/decision/undo`,
          payloadHash: idempotencyPayloadHash(body),
        },
        async () => {
          const at = this.clock.now();
          const undo = { userId, decisionId: body.decisionId, version: body.version, actor };
          outcomes.push(await this.decisions.undoApplication(tx, undo, at));
          return this.details.load(tx, userId, at);
        },
        mentorshipDetailSchema,
      ),
    );
    for (const outcome of outcomes) await this.decisions.deliver(outcome);
    return detail;
  }
}
