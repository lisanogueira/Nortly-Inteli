import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type { OAuthProvider } from '../interfaces/user.interface';
import { authService } from '../services/auth.service';

export function useOAuth() {
  const { t } = useTranslation('auth');
  const toast = useToast();
  const navigate = useNavigate();
  const [pendingProvider, setPendingProvider] = useState<OAuthProvider | null>(null);
  useEffect(() => {
    const outcome = new URLSearchParams(window.location.search).get('oauth');
    if (outcome === 'suspended' || outcome === 'banned') {
      void navigate({ to: '/conta-bloqueada', search: { motivo: outcome }, replace: true });
      return;
    }
    if (outcome !== 'error') return;
    toast.error(t('errors.oauth'));
    window.history.replaceState(window.history.state, '', window.location.pathname);
  }, [navigate, t, toast]);
  return {
    pendingProvider,
    continueWith: (provider: OAuthProvider) => {
      setPendingProvider(provider);
      authService.beginOAuth(provider);
    },
  };
}
