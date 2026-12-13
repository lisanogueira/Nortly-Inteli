import { http } from '@/shared/lib/http';
import type { ProgressOverview, TimerCompletion } from '../interfaces/progress.interface';
import { progressOverviewSchema, timerCompletionSchema } from '../schemas/progress.schema';

export const progressService = {
  async overview(): Promise<ProgressOverview> {
    const { data } = await http.get<unknown>('/progress');
    return progressOverviewSchema.parse(data);
  },
  async completeTimer(activeSeconds: number): Promise<TimerCompletion> {
    const { data } = await http.post<unknown>('/timer/complete', { activeSeconds });
    return timerCompletionSchema.parse(data);
  },
};
