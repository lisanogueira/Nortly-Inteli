import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useForm, type UseFormRegisterReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type { StickerId } from '../interfaces/album.interface';
import { shareFormSchema, type ShareFormValues } from '../schemas/album.schema';
import { albumService } from '../services/album.service';

export interface ShareStickerController {
  stickerId: StickerId | null;
  field: UseFormRegisterReturn<'text'>;
  error: string | undefined;
  sharing: boolean;
  open: (stickerId: StickerId) => void;
  close: () => void;
  submit: () => void;
}

export function useShareSticker(onShared?: () => void): ShareStickerController {
  const { t } = useTranslation('album');
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [stickerId, setStickerId] = useState<StickerId | null>(null);
  const form = useForm<ShareFormValues>({
    resolver: zodResolver(shareFormSchema),
    defaultValues: { text: '' },
  });
  const share = useMutation({
    mutationFn: ({ id, text }: { id: StickerId; text: string }) => albumService.share(id, text),
    onSuccess: (postId) => {
      setStickerId(null);
      toast.success(t('share.success'));
      void queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === 'community' || query.queryKey[0] === 'album',
      });
      onShared?.();
      void navigate({ to: '/comunidade/$postId', params: { postId } });
    },
    onError: () => {
      toast.error(t('share.error'));
    },
  });
  return {
    stickerId,
    field: form.register('text'),
    error: form.formState.errors.text?.message,
    sharing: share.isPending,
    open: (id) => {
      form.reset({ text: t('share.defaultText', { title: t(`stickers.${id}.title`) }) });
      setStickerId(id);
    },
    close: () => {
      setStickerId(null);
    },
    submit: () => {
      void form.handleSubmit((values) => {
        if (stickerId) share.mutate({ id: stickerId, text: values.text });
      })();
    },
  };
}
