import { Inject, Injectable } from '@nestjs/common';
import type { Tx } from '../database/tx';
import { INTERVIEW_REPOSITORY, type InterviewRepository } from './interfaces/interview.repository';
import {
  RESUME_ANALYSIS_REPOSITORY,
  type ResumeAnalysisRepository,
} from './interfaces/resume-analysis.repository';

@Injectable()
export class SavedAiResults {
  constructor(
    @Inject(RESUME_ANALYSIS_REPOSITORY) private readonly analyses: ResumeAnalysisRepository,
    @Inject(INTERVIEW_REPOSITORY) private readonly interviews: InterviewRepository,
  ) {}

  async counts(tx: Tx, userId: string): Promise<{ resume: number; interview: number }> {
    const resume = await this.analyses.count(tx, userId);
    const interview = await this.interviews.countCompleted(tx, userId);
    return { resume, interview };
  }

  clear(tx: Tx, userId: string, kind: 'resume' | 'interview'): Promise<void> {
    return kind === 'resume'
      ? this.analyses.deleteAll(tx, userId)
      : this.interviews.deleteAll(tx, userId);
  }
}
