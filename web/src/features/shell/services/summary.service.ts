import { http } from '@/shared/lib/http';
import type { ShellSummary } from '../interfaces/summary.interface';
import { shellSummarySchema } from '../schemas/summary.schema';

export const summaryService = {
  async get(): Promise<ShellSummary> {
    const { data } = await http.get<unknown>('/me/summary');
    return shellSummarySchema.parse(data);
  },
};
