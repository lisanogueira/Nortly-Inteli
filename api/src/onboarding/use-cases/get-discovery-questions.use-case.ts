import { Inject, Injectable } from '@nestjs/common';
import { CONTENT_REPOSITORY, type ContentRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import type { DiscoveryQuestionsResponse } from '../dtos/onboarding.dto';

@Injectable()
export class GetDiscoveryQuestionsUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
  ) {}

  execute(): Promise<DiscoveryQuestionsResponse> {
    return this.database.transaction(async (tx) => ({
      questions: (await this.content.listDiscoveryQuestions(tx)).map((question) => ({
        id: question.id,
        prompt: question.prompt,
        options: question.options.map((option) => ({ id: option.id, label: option.label })),
      })),
    }));
  }
}
