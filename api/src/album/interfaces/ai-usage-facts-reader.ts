import type { Tx } from '../../database/tx';

export interface AiUsageFacts {
  usedResume: boolean;
  usedInterview: boolean;
}

export interface AiUsageFactsReader {
  factsOf(tx: Tx, userId: string): Promise<AiUsageFacts>;
}

export const AI_USAGE_FACTS_READER = Symbol('AI_USAGE_FACTS_READER');
