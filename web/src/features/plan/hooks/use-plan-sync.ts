import { useQueryClient } from '@tanstack/react-query';
import { authKeys } from '@/features/auth';
import { profileKeys } from '@/features/profile';
import { summaryKeys } from '@/features/shell';
import type { PlanOverview } from '../interfaces/plan.interface';
import { planKeys } from '../services/plan.queries';

export function usePlanSync(): (plan: PlanOverview) => void {
  const queryClient = useQueryClient();
  return (plan) => {
    queryClient.setQueryData(planKeys.overview(), plan);
    void queryClient.invalidateQueries({ queryKey: summaryKeys.all });
    void queryClient.invalidateQueries({ queryKey: authKeys.all });
    void queryClient.invalidateQueries({ queryKey: profileKeys.all });
  };
}
