import { Inject, Injectable } from '@nestjs/common';
import { PlanUsage } from '../billing';
import type { Tx } from '../database/tx';
import type { AiUsageFacts, AiUsageFactsReader } from './interfaces/ai-usage-facts-reader';

@Injectable()
export class MeteredAiUsageFacts implements AiUsageFactsReader {
  constructor(@Inject(PlanUsage) private readonly usage: PlanUsage) {}

  async factsOf(tx: Tx, userId: string): Promise<AiUsageFacts> {
    const used = await this.usage.usedTools(tx, userId);
    return { usedResume: used.resume, usedInterview: used.interview };
  }
}
