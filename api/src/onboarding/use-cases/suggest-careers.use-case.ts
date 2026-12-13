import { Inject, Injectable } from '@nestjs/common';
import { CONTENT_REPOSITORY, type ContentRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import { suggestCareers } from '../domain/suggest-careers';
import type { DiscoveryResponse } from '../dtos/onboarding.dto';

interface Answer {
  questionId: string;
  optionId: string;
}

@Injectable()
export class SuggestCareersUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
  ) {}

  execute(answers: Answer[]): Promise<DiscoveryResponse> {
    return this.database.transaction(async (tx) => {
      const careers = await this.content.listCareers(tx);
      const questions = await this.content.listDiscoveryQuestions(tx);
      const published = careers.filter((career) => career.published).map((career) => career.id);
      return { suggestions: suggestCareers(questions, published, answers) };
    });
  }
}
