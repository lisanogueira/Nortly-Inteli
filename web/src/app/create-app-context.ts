import { installAuthHttp } from '@/features/auth';
import { createQueryClient } from './query-client';
import { createAppRouter } from './router';

export function createAppContext() {
  const queryClient = createQueryClient();
  const router = createAppRouter(queryClient);
  installAuthHttp(
    queryClient,
    (reason) => {
      void router.navigate({ to: reason === 'expired' ? '/sessao-expirada' : '/entrar' });
    },
    (block) => {
      void router.navigate({
        to: '/conta-bloqueada',
        search: { motivo: block.reason, ...(block.until ? { ate: block.until } : {}) },
      });
    },
    () => {
      void router.navigate({ to: '/onboarding' });
    },
  );
  return { queryClient, router };
}
