import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import { failureOf } from '../domain/failure';
import { publishIssues } from '../domain/publish-issues';
import { draftsQueries } from '../services/drafts.queries';
import { draftsService } from '../services/drafts.service';
import { stalePayloadSchema } from '../schemas/draft.schema';
import type { DraftDocument, DraftView } from '../interfaces/draft.interface';

interface Conflict {
  version: number | null;
  server: DraftView | null;
}

export function useDraft(initial: DraftView, careerHasRevision: boolean) {
  const { t } = useTranslation('adminTrails');
  const toast = useToast();
  const client = useQueryClient();
  const navigate = useNavigate();
  const form = useForm<DraftDocument>({ defaultValues: initial.content });
  const [version, setVersion] = useState(initial.version);
  const [serverIssues, setServerIssues] = useState(initial.issues);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [selected, setSelected] = useState(0);
  const [discarding, setDiscarding] = useState(false);
  const summary = useWatch({ control: form.control, name: 'summary' });
  const dayToDay = useWatch({ control: form.control, name: 'dayToDay' });
  const stages = useWatch({ control: form.control, name: 'stages' });
  const dirty = form.formState.isDirty;
  const issues = dirty
    ? publishIssues({ summary, dayToDay, stages }, careerHasRevision)
    : serverIssues;
  const refreshQueries = () => {
    void client.invalidateQueries({ queryKey: ['admin-trails', 'catalog'] });
    void client.invalidateQueries({ queryKey: ['admin-audit'] });
  };
  const adopt = (view: DraftView) => {
    setVersion(view.version);
    setServerIssues(view.issues);
    client.setQueryData(draftsQueries.detail(initial.id).queryKey, view);
  };
  const save = useMutation({
    mutationFn: (input: { content: DraftDocument; version: number }) =>
      draftsService.save(initial.id, input.content, input.version),
    onSuccess: (view, input) => {
      adopt(view);
      setConflict(null);
      form.reset(input.content, { keepValues: true });
      refreshQueries();
      toast.success(t('draftSaved'));
    },
    onError: async (error) => {
      const failure = failureOf(error);
      toast.error(t(`failures.${failure.key}`));
      if (failure.key !== 'stale_version') return;
      const stale = stalePayloadSchema.safeParse(failure.details);
      const server = await draftsService.get(initial.id).catch(() => null);
      setConflict({
        version: server?.version ?? (stale.success ? stale.data.currentVersion : null),
        server,
      });
    },
  });
  const discard = useMutation({
    mutationFn: () => draftsService.discard(initial.id, version),
    onSuccess: () => {
      setDiscarding(false);
      client.removeQueries({ queryKey: draftsQueries.detail(initial.id).queryKey });
      refreshQueries();
      toast.success(t('draftDiscarded'));
      void navigate({ to: '/trilhas/carreiras/$careerId', params: { careerId: initial.careerId } });
    },
    onError: (error) => {
      setDiscarding(false);
      toast.error(t(`failures.${failureOf(error).key}`));
    },
  });
  const submit = form.handleSubmit((content) => {
    save.mutate({ content, version });
  });
  const keepMine = form.handleSubmit((content) => {
    if (conflict !== null && conflict.version !== null)
      save.mutate({ content, version: conflict.version });
  });
  const useServer = () => {
    if (!conflict?.server) return;
    form.reset(conflict.server.content);
    adopt(conflict.server);
    setConflict(null);
  };
  return {
    form,
    version,
    issues,
    issueSource: dirty ? ('local' as const) : ('server' as const),
    dirty,
    conflict,
    selected,
    setSelected,
    discarding,
    setDiscarding,
    saving: save.isPending,
    discardPending: discard.isPending,
    submit,
    keepMine,
    useServer,
    discard: () => {
      discard.mutate();
    },
  };
}
