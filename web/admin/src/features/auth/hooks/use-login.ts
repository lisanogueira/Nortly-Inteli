import { useState } from 'react';
import { getRouteApi, useNavigate } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { adminEnv } from '@admin/shared/lib/env';
import { googleStartUrl, previewSignIn } from '../services/auth.service';

const route = getRouteApi('/entrar');

export function useLogin() {
  const { erro, convite } = route.useSearch();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [previewRole, setPreviewRole] = useState<'founder' | 'reviewer' | 'newcomer'>('founder');
  const preview = useMutation({
    mutationFn: previewSignIn,
    onSuccess: (session) => {
      client.setQueryData(['admin-session'], session);
      void navigate({ to: '/entrar/segundo-fator' });
    },
  });
  function start() {
    if (adminEnv.apiMock) preview.mutate(previewRole);
    else window.location.assign(googleStartUrl(convite));
  }
  return {
    start,
    failure: erro ?? null,
    pending: preview.isPending,
    previewRole,
    setPreviewRole,
  };
}
