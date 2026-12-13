import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import QRCode from 'qrcode';
import { toApiError } from '@/shared/lib/api-error';
import { codeSchema, type CodeValues } from '../schemas/mfa.schema';
import type { AdminSession } from '../interfaces/session.interface';
import { confirmEnrollment, startEnrollment } from '../services/mfa.service';

interface Confirmed {
  session: AdminSession;
  recoveryCodes: string[];
}

export function useMfaEnrollment(enabled: boolean) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const [confirmed, setConfirmed] = useState<Confirmed | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const form = useForm<CodeValues>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: '' },
  });
  const enrollment = useQuery({
    queryKey: ['admin-mfa-enrollment'],
    queryFn: startEnrollment,
    enabled: enabled && !confirmed,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const otpauthUri = enrollment.data;
  useEffect(() => {
    if (!otpauthUri) return;
    let current = true;
    void QRCode.toDataURL(otpauthUri, { margin: 1, width: 224 }).then((url) => {
      if (current) setQr(url);
    });
    return () => {
      current = false;
    };
  }, [otpauthUri]);
  const confirm = useMutation({
    mutationFn: (values: CodeValues) => confirmEnrollment(values.code),
    onSuccess: setConfirmed,
    onError: (error) => {
      const apiError = toApiError(error);
      form.setError('code', { message: apiError.code });
    },
  });
  function finish() {
    if (!confirmed) return;
    client.setQueryData(['admin-session'], confirmed.session);
    void navigate({ to: '/' });
  }
  return {
    form,
    qr,
    secret: otpauthUri ? (new URL(otpauthUri).searchParams.get('secret') ?? null) : null,
    loading: enrollment.isPending && enabled,
    failed: enrollment.isError,
    retry: () => {
      void enrollment.refetch();
    },
    recoveryCodes: confirmed?.recoveryCodes ?? null,
    pending: confirm.isPending,
    submit: form.handleSubmit((values) => {
      confirm.mutate(values);
    }),
    finish,
  };
}
