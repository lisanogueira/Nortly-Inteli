import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, UnprocessableError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { newId } from '../../common/ids';
import { DatabaseService } from '../../database/database.service';
import type { Tx } from '../../database/tx';
import { essayPrompts, findPrompt, type EssayPrompt } from '../domain/essay-prompts';
import { words } from '../domain/essay-stats';
import { essayView, type EssayView } from '../domain/essay-view';
import type { CreateEssayBody } from '../dtos/writing-lab.dto';
import {
  ESSAY_REPOSITORY,
  type EssayRecord,
  type EssayRepository,
} from '../interfaces/essay.repository';

export interface PromptsResponse {
  prompts: EssayPrompt[];
}

export interface EssaySummaryView {
  id: string;
  promptId: string;
  title: string;
  updatedAt: string;
  versionCount: number;
  lastWordCount: number | null;
}

export interface EssayListResponse {
  essays: EssaySummaryView[];
}
function promptOf(promptId: string): EssayPrompt {
  const prompt = findPrompt(promptId);
  if (!prompt) throw new NotFoundError('Prompt not found', 'prompt_not_found');
  return prompt;
}

@Injectable()
export class EssaysUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(ESSAY_REPOSITORY) private readonly essays: EssayRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  prompts(): PromptsResponse {
    return { prompts: essayPrompts };
  }

  list(userId: string): Promise<EssayListResponse> {
    return this.database.transaction(async (tx) => {
      const rows = await this.essays.listByUser(tx, userId);
      return {
        essays: rows.map((row) => ({
          id: row.id,
          promptId: row.promptId,
          title: row.title,
          updatedAt: row.updatedAt.toISOString(),
          versionCount: row.versionCount,
          lastWordCount: row.lastWordCount,
        })),
      };
    });
  }

  create(userId: string, body: CreateEssayBody): Promise<EssayView> {
    const prompt = findPrompt(body.promptId);
    if (!prompt) {
      throw new UnprocessableError('prompt_not_found', 'Unknown essay prompt');
    }
    const at = this.clock.now();
    const essay: EssayRecord = {
      id: newId(),
      userId,
      promptId: prompt.id,
      title: body.title ?? prompt.title,
      createdAt: at,
      updatedAt: at,
    };
    return this.database.transaction(async (tx) => {
      await this.essays.create(tx, essay);
      return essayView(essay, prompt, []);
    });
  }

  get(userId: string, essayId: string): Promise<EssayView> {
    return this.database.transaction((tx) => this.view(tx, userId, essayId));
  }

  saveVersion(userId: string, essayId: string, text: string): Promise<EssayView> {
    return this.database.transaction(async (tx) => {
      const essay = await this.owned(tx, userId, essayId);
      await this.essays.addVersion(tx, {
        id: newId(),
        essayId: essay.id,
        text,
        wordCount: words(text).length,
        createdAt: this.clock.now(),
      });
      return this.view(tx, userId, essayId);
    });
  }

  async owned(tx: Tx, userId: string, essayId: string): Promise<EssayRecord> {
    const essay = await this.essays.findOwned(tx, userId, essayId);
    if (!essay) throw new NotFoundError('Essay not found', 'essay_not_found');
    return essay;
  }

  async view(tx: Tx, userId: string, essayId: string): Promise<EssayView> {
    const essay = await this.owned(tx, userId, essayId);
    const versions = await this.essays.versions(tx, essay.id);
    return essayView(essay, promptOf(essay.promptId), versions);
  }
}
