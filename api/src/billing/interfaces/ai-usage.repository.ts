import type { Tx } from '../../database/tx';

export type AiTool = 'resume' | 'interview';

export interface AiUsageInput {
  id: string;
  userId: string;
  tool: AiTool;
  occurredAt: Date;
}

export interface AiUsageRepository {
  record(tx: Tx, usage: AiUsageInput): Promise<void>;
  countBetween(tx: Tx, userId: string, start: Date, end: Date): Promise<Record<AiTool, number>>;
  usedTools(tx: Tx, userId: string): Promise<Record<AiTool, boolean>>;
  lockQuota(tx: Tx, userId: string): Promise<void>;
}

export const AI_USAGE_REPOSITORY = Symbol('AI_USAGE_REPOSITORY');
