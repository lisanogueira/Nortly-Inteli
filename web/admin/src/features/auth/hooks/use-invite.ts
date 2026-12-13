import { useEffect, useState } from 'react';
import { getRouteApi, useNavigate } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toApiError } from '@/shared/lib/api-error';
import { adminEnv } from '@admin/shared/lib/env';
import { googleStartUrl, previewAcceptInvite } from '../services/auth.service';

const route = getRouteApi('/convite');

export function useInvite() {
  const { token: fromUrl } = route.useSearch();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [token] = useState<string | null>(fromUrl ?? null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (fromUrl) void navigate({ to: '/convite', search: {}, replace: true });
  }, [fromUrl, navigate]);
  const preview = useMutation({
    mutationFn: previewAcceptInvite,
    onSuccess: (session) => {
      client.setQueryData(['admin-session'], session);
      void navigate({ to: '/entrar/segundo-fator' });
    },
    onError: (error) => {
      const code = toApiError(error).code;
      if (code === 'convite_invalido' || code === 'convite_email') {
        void navigate({ to: '/entrar', search: { erro: code } });
        return;
      }
      setFailed(true);
    },
  });
  function accept() {
    if (!token) return;
    setFailed(false);
    if (adminEnv.apiMock) preview.mutate(token);
    else window.location.assign(googleStartUrl(token));
  }
  return { hasToken: token !== null, accept, pending: preview.isPending, failed };
}
