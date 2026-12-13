import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { authService } from '../services/auth.service';

export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const mutation = useMutation({
    mutationFn: () => authService.logout(),
    onSettled: () => {
      queryClient.clear();
      void navigate({ to: '/entrar' });
    },
  });
  return {
    loggingOut: mutation.isPending,
    logout: () => {
      mutation.mutate();
    },
  };
}
