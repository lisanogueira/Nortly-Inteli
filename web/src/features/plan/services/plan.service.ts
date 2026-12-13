import { http } from '@/shared/lib/http';
import type { PlanOverview, SubscribeInput } from '../interfaces/plan.interface';
import { planOverviewSchema } from '../schemas/plan.schema';

export const planService = {
  async overview(): Promise<PlanOverview> {
    const { data } = await http.get<unknown>('/plans');
    return planOverviewSchema.parse(data);
  },
  async subscribe(input: SubscribeInput): Promise<PlanOverview> {
    const { data } = await http.post<unknown>('/subscription', input);
    return planOverviewSchema.parse(data);
  },
  async cancel(): Promise<PlanOverview> {
    const { data } = await http.delete<unknown>('/subscription');
    return planOverviewSchema.parse(data);
  },
  async resume(): Promise<PlanOverview> {
    const { data } = await http.patch<unknown>('/subscription', { cancelAtPeriodEnd: false });
    return planOverviewSchema.parse(data);
  },
};
