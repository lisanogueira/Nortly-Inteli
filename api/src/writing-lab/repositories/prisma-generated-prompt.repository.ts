import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { Tx } from '../../database/tx';
import type {
  GeneratedPromptRecord,
  GeneratedPromptRepository,
} from '../interfaces/generated-prompt.repository';

const tipsSchema = z.array(z.string());

interface PromptRow {
  id: string;
  userId: string;
  title: string;
  text: string;
  focus: string;
  tips: unknown;
  modelId: string;
  createdAt: Date;
}

function toRecord(row: PromptRow): GeneratedPromptRecord {
  const tips = tipsSchema.safeParse(row.tips);
  return { ...row, tips: tips.success ? tips.data : [] };
}

@Injectable()
export class PrismaGeneratedPromptRepository implements GeneratedPromptRepository {
  async create(tx: Tx, prompt: GeneratedPromptRecord): Promise<void> {
    await tx.generatedPrompt.create({ data: prompt });
  }

  async listByUser(tx: Tx, userId: string): Promise<GeneratedPromptRecord[]> {
    const rows = await tx.generatedPrompt.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    return rows.map(toRecord);
  }

  async findOwned(tx: Tx, userId: string, id: string): Promise<GeneratedPromptRecord | null> {
    const row = await tx.generatedPrompt.findFirst({ where: { id, userId } });
    return row ? toRecord(row) : null;
  }

  countSince(tx: Tx, userId: string, since: Date): Promise<number> {
    return tx.generatedPrompt.count({ where: { userId, createdAt: { gte: since } } });
  }
}
