import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { flagReasonSchema, type FlagReasonValues } from '../schemas/settings-form.schema';
import { settingsService } from '../services/settings.service';
import type { FlagChange } from '../interfaces/settings.interface';
import { useSettingsMutation } from './use-settings-mutation';

export function useFlagChange() {
  const [change, setChange] = useState<FlagChange | null>(null);
  const form = useForm<FlagReasonValues>({
    resolver: zodResolver(flagReasonSchema),
    defaultValues: { reason: '' },
  });
  const close = () => {
    setChange(null);
    form.reset();
  };
  const mutation = useSettingsMutation<FlagReasonValues>({
    run: (values, key) => {
      if (!change) return Promise.reject(new Error('no_flag_change'));
      return settingsService.updateFlag(
        change.flag.key,
        { enabled: change.enabled, reason: values.reason.trim(), version: change.flag.version },
        key,
      );
    },
    onDone: close,
  });
  return {
    change,
    form,
    pending: mutation.pending,
    failureKey: mutation.failureKey,
    open: (next: FlagChange) => {
      mutation.clearFailure();
      setChange(next);
    },
    close,
    submit: form.handleSubmit((values) => {
      mutation.mutate(values);
    }),
  };
}
