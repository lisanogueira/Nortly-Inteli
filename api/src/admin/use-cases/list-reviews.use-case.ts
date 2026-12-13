import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { MentorshipDecisions } from '../../mentorship';
import type { Reviews } from '../dtos/admin.dto';

@Injectable()
export class ListReviewsUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(MentorshipDecisions) private readonly decisions: MentorshipDecisions,
  ) {}

  execute(): Promise<Reviews> {
    return this.database.transaction(async (tx) => {
      const pending = await this.decisions.pending(tx);
      return {
        mentorships: pending.mentorships.map((entry) => ({
          userId: entry.userId,
          name: entry.name,
          email: entry.email,
          linkedinUrl: entry.linkedinUrl,
          jobTitle: entry.jobTitle,
          reason: entry.reason,
          submittedAt: entry.submittedAt.toISOString(),
        })),
        trails: pending.trails.map((entry) => ({
          id: entry.id,
          mentorId: entry.mentorId,
          mentorName: entry.mentorName,
          name: entry.name,
          careerId: entry.careerId,
          steps: entry.steps,
          submittedAt: entry.submittedAt.toISOString(),
        })),
      };
    });
  }
}
