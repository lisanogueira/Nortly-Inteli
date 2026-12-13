import type { QueryClient } from '@tanstack/react-query';
import {
  setAccountBlockedHandler,
  setOnboardingRequiredHandler,
  setUnauthorizedHandler,
  type AccountBlock,
} from '@/shared/lib/http';
import type { User } from '../interfaces/user.interface';
import { authKeys } from './auth.queries';

const publicPaths = [
  '/',
  '/bem-vindo',
  '/entrar',
  '/cadastro',
  '/onboarding',
  '/esqueci-senha',
  '/sessao-expirada',
  '/conta-bloqueada',
];

export type UnauthorizedReason = 'signed-out' | 'expired';

export function installAuthHttp(
  queryClient: QueryClient,
  onUnauthorized: (reason: UnauthorizedReason) => void,
  onBlocked: (block: AccountBlock) => void,
  onOnboardingRequired: () => void,
): void {
  setAccountBlockedHandler((block) => {
    queryClient.removeQueries({ queryKey: authKeys.me() });
    if (window.location.pathname === '/conta-bloqueada') return;
    onBlocked(block);
  });
  setUnauthorizedHandler(() => {
    const hadSession = queryClient.getQueryData(authKeys.me()) !== undefined;
    queryClient.removeQueries({ queryKey: authKeys.me() });
    if (publicPaths.includes(window.location.pathname)) return;
    onUnauthorized(hadSession ? 'expired' : 'signed-out');
  });
  setOnboardingRequiredHandler(() => {
    if (window.location.pathname === '/onboarding') return;
    queryClient.setQueryData<User>(authKeys.me(), (current) =>
      current ? { ...current, onboardingCompleted: false } : current,
    );
    onOnboardingRequired();
  });
}
