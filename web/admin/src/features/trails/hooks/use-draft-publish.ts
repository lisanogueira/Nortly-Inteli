import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useStepUp } from '@admin/features/auth';
import { toApiError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import { failureOf } from '../domain/failure';
import { draftsQueries } from '../services/drafts.queries';
import { draftsService } from '../services/drafts.service';
import { publishBlockedSchema, publishFormSchema, type PublishForm } from '../schemas/draft.schema';
import type { DraftIssue } from '../interfaces/draft.interface';

export function useDraftPublish(input: { draftId: string; careerId: string; version: number }) {
  const { t } = useTranslation('adminTrails');
  const toast = useToast();
  const client = useQueryClient();
  const navigate = useNavigate();
  const stepUp = useStepUp();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [blocked, setBlocked] = useState<DraftIssue[]>([]);
  const [failureKey, setFailureKey] = useState<string | null>(null);
  const preview = useQuery({ ...draftsQueries.preview(input.draftId), enabled: previewOpen });
  const form = useForm<PublishForm>({
    resolver: zodResolver(publishFormSchema),
    defaultValues: { note: '' },
  });
  const publish = useMutation({
    mutationFn: (values: PublishForm) =>
      stepUp.run((key) => draftsService.publish(input.draftId, input.version, values.note, key)),
    onSuccess: () => {
      setPublishOpen(false);
      setBlocked([]);
      setFailureKey(null);
      form.reset({ note: '' });
      client.removeQueries({ queryKey: draftsQueries.detail(input.draftId).queryKey });
      void client.invalidateQueries({ queryKey: ['admin-trails'] });
      void client.invalidateQueries({ queryKey: ['admin-audit'] });
      toast.success(t('published'));
      void navigate({ to: '/trilhas/carreiras/$careerId', params: { careerId: input.careerId } });
    },
    onError: (error) => {
      if (error instanceof Error && error.message === 'step_up_cancelled') return;
      const failure = failureOf(error);
      setFailureKey(failure.key);
      if (failure.key === 'draft_not_publishable') {
        const details = publishBlockedSchema.safeParse(toApiError(error).details);
        setBlocked(details.success ? details.data.issues : []);
        return;
      }
      toast.error(t(`failures.${failure.key}`));
    },
  });
  const openPublish = () => {
    setBlocked([]);
    setFailureKey(null);
    setPublishOpen(true);
  };
  return {
    stepUp,
    previewOpen,
    setPreviewOpen,
    preview,
    publishOpen,
    closePublish: () => {
      setPublishOpen(false);
    },
    openPublish,
    blocked,
    failureKey,
    form,
    pending: publish.isPending,
    submit: form.handleSubmit((values) => {
      publish.mutate(values);
    }),
  };
}
