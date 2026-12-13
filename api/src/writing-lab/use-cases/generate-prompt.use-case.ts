import { Inject, Injectable } from '@nestjs/common';
import { PaymentRequiredError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { newId } from '../../common/ids';
import { DatabaseService } from '../../database/database.service';
import type { EssayPrompt } from '../domain/essay-prompts';
import { copiedFromOfficial } from '../domain/official-prompts';
import { composePromptText, generatedPromptView, promptTips } from '../domain/prompt-draft';
import {
  GENERATED_PROMPT_REPOSITORY,
  type GeneratedPromptRepository,
} from '../interfaces/generated-prompt.repository';
import {
  FALLBACK_PROMPT_GENERATOR,
  PROMPT_GENERATOR,
  type GeneratedDraft,
  type PromptGenerator,
} from '../interfaces/prompt-generator';

export const dailyPromptLimit = 5;
const millisecondsPerDay = 86_400_000;

@Injectable()
export class GeneratePromptUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(GENERATED_PROMPT_REPOSITORY) private readonly prompts: GeneratedPromptRepository,
    @Inject(PROMPT_GENERATOR) private readonly generator: PromptGenerator,
    @Inject(FALLBACK_PROMPT_GENERATOR) private readonly fallback: PromptGenerator,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(userId: string): Promise<EssayPrompt> {
    const at = this.clock.now();
    const existing = await this.database.transaction(async (tx) => {
      const used = await this.prompts.countSince(
        tx,
        userId,
        new Date(at.getTime() - millisecondsPerDay),
      );
      if (used >= dailyPromptLimit) {
        throw new PaymentRequiredError('prompt_limit_reached', 'Daily prompt limit reached');
      }
      return this.prompts.listByUser(tx, userId);
    });
    const input = { seed: at.getTime() % 1_000_003, avoidTitles: existing.map((row) => row.title) };
    const { draft, modelId } = await this.draft(input);
    const record = {
      id: newId(),
      userId,
      title: draft.title,
      text: composePromptText(draft),
      focus: draft.focus,
      tips: promptTips(draft),
      modelId,
      createdAt: at,
    };
    await this.database.transaction((tx) => this.prompts.create(tx, record));
    return generatedPromptView(record);
  }

  private async draft(input: {
    seed: number;
    avoidTitles: string[];
  }): Promise<{ draft: GeneratedDraft; modelId: string }> {
    try {
      const draft = await this.generator.generate(input);
      if (copiedFromOfficial(composePromptText(draft)) === null) {
        return { draft, modelId: this.generator.modelId };
      }
    } catch {
      return { draft: await this.fallback.generate(input), modelId: this.fallback.modelId };
    }
    return { draft: await this.fallback.generate(input), modelId: this.fallback.modelId };
  }
}
