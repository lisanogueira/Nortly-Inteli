import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import type { User } from '../interfaces/user.interface';
import { authKeys } from '../services/auth.queries';

export function useAuthSuccess() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return (user: User) => {
    queryClient.setQueryData(authKeys.me(), user);
    void navigate({ to: user.onboardingCompleted ? '/' : '/onboarding' });
  };
}
