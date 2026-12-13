import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { INTERVIEW_REPOSITORY, type InterviewRepository } from '../interfaces/interview.repository';

@Injectable()
export class DiscardInterviewUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(INTERVIEW_REPOSITORY) private readonly interviews: InterviewRepository,
  ) {}

  execute(userId: string, id: string): Promise<void> {
    return this.database.transaction((tx) => this.interviews.deletePendingById(tx, userId, id));
  }
}
