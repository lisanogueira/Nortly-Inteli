import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, PaymentRequiredError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { findPrompt } from '../domain/essay-prompts';
import type { EssayView } from '../domain/essay-view';
import { groundReview } from '../domain/ground-review';
import { ESSAY_REVIEWER, type EssayReviewer } from '../interfaces/essay-reviewer';
import { ESSAY_REPOSITORY, type EssayRepository } from '../interfaces/essay.repository';
import { EssaysUseCase } from './essays.use-case';

export const dailyReviewLimit = 10;
const millisecondsPerDay = 86_400_000;

@Injectable()
export class ReviewVersionUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(ESSAY_REPOSITORY) private readonly essays: EssayRepository,
    @Inject(ESSAY_REVIEWER) private readonly reviewer: EssayReviewer,
    @Inject(EssaysUseCase) private readonly essaysUseCase: EssaysUseCase,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(userId: string, essayId: string, number: number): Promise<EssayView> {
    const at = this.clock.now();
    const { version, promptId } = await this.database.transaction(async (tx) => {
      const essay = await this.essaysUseCase.owned(tx, userId, essayId);
      const used = await this.essays.reviewsSince(
        tx,
        userId,
        new Date(at.getTime() - millisecondsPerDay),
      );
      if (used >= dailyReviewLimit) {
        throw new PaymentRequiredError('review_limit_reached', 'Daily review limit reached');
      }
      const versions = await this.essays.versions(tx, essay.id);
      const found = versions.find((candidate) => candidate.number === number);
      if (!found) throw new NotFoundError('Version not found', 'version_not_found');
      return { version: found, promptId: essay.promptId };
    });
    const prompt = findPrompt(promptId);
    const review = await this.reviewer.review({
      promptTitle: prompt?.title ?? '',
      promptText: prompt?.text ?? '',
      text: version.text,
    });
    return this.database.transaction(async (tx) => {
      await this.essays.saveReview(
        tx,
        version.id,
        groundReview(version.text, review),
        this.reviewer.modelId,
        at,
      );
      return this.essaysUseCase.view(tx, userId, essayId);
    });
  }
}
