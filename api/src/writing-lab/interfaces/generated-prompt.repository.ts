import type { Tx } from '../../database/tx';

export interface GeneratedPromptRecord {
  id: string;
  userId: string;
  title: string;
  text: string;
  focus: string;
  tips: string[];
  modelId: string;
  createdAt: Date;
}

export interface GeneratedPromptRepository {
  create(tx: Tx, prompt: GeneratedPromptRecord): Promise<void>;
  listByUser(tx: Tx, userId: string): Promise<GeneratedPromptRecord[]>;
  findOwned(tx: Tx, userId: string, id: string): Promise<GeneratedPromptRecord | null>;
  countSince(tx: Tx, userId: string, since: Date): Promise<number>;
}

export const GENERATED_PROMPT_REPOSITORY = Symbol('GENERATED_PROMPT_REPOSITORY');
