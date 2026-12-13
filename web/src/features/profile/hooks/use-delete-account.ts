import type { BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type { DeleteAccountInput } from '../interfaces/account.interface';
import { deleteAccountFormSchema, deleteConfirmationWord } from '../schemas/account.schema';
import { profileService } from '../services/profile.service';

export function useDeleteAccount() {
  const { t } = useTranslation('profile');
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const form = useForm<DeleteAccountInput>({
    resolver: zodResolver(deleteAccountFormSchema),
    defaultValues: { confirmation: '' },
  });
  const typed = useWatch({ control: form.control, name: 'confirmation' });
  const remove = useMutation({
    mutationFn: (input: DeleteAccountInput) =>
      profileService.deleteAccount({ confirmation: input.confirmation.trim() }),
    onSuccess: () => {
      setOpen(false);
      queryClient.clear();
      toast.success(t('privacy.deleteDialog.deleted'));
      void navigate({ to: '/entrar' });
    },
    onError: () => {
      toast.error(t('privacy.deleteDialog.error'));
    },
  });
  return {
    open,
    form,
    deleting: remove.isPending,
    confirmed: typed.trim() === deleteConfirmationWord,
    start: () => {
      form.reset({ confirmation: '' });
      setOpen(true);
    },
    close: () => {
      if (remove.isPending) return;
      setOpen(false);
    },
    submit: (event?: BaseSyntheticEvent) => {
      void form.handleSubmit((values) => {
        remove.mutate(values);
      })(event);
    },
  };
}
