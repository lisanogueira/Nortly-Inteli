import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import { failureOf } from '../domain/failure';
import { catalogQueries } from '../services/catalog.queries';
import { catalogService } from '../services/catalog.service';
import { careerFormSchema, type CareerForm } from '../schemas/catalog.schema';

export function useCareers(enabled: boolean) {
  const { t } = useTranslation('adminTrails');
  const toast = useToast();
  const client = useQueryClient();
  const navigate = useNavigate();
  const query = useQuery({ ...catalogQueries.careers(), enabled });
  const [creating, setCreating] = useState(false);
  const form = useForm<CareerForm>({
    resolver: zodResolver(careerFormSchema),
    defaultValues: { name: '' },
  });
  const create = useMutation({
    mutationFn: (values: CareerForm) => catalogService.createCareer(values.name),
    onSuccess: (career) => {
      setCreating(false);
      form.reset({ name: '' });
      void client.invalidateQueries({ queryKey: ['admin-trails', 'catalog'] });
      void client.invalidateQueries({ queryKey: ['admin-audit'] });
      toast.success(t('careerCreated'));
      void navigate({ to: '/trilhas/carreiras/$careerId', params: { careerId: career.id } });
    },
    onError: (error) => {
      toast.error(t(`failures.${failureOf(error).key}`));
    },
  });
  const rows = query.data ?? [];
  const status = query.isPending
    ? 'loading'
    : query.isError
      ? 'error'
      : rows.length === 0
        ? 'empty'
        : 'success';
  return {
    query,
    rows,
    status,
    creating,
    setCreating,
    form,
    pending: create.isPending,
    submit: form.handleSubmit((values) => {
      create.mutate(values);
    }),
  };
}
