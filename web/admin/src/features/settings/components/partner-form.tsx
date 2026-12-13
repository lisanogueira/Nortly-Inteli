import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { TextField } from '@/shared/ui/text-field';
import { Button } from '@/shared/ui/button';
import type { PartnerValues } from '../interfaces/settings.interface';
import { partnerFormSchema } from '../schemas/settings-form.schema';

interface PartnerFormProps {
  initial?: PartnerValues;
  submitLabel: string;
  pending: boolean;
  onSubmit: (value: PartnerValues) => void;
}

export function PartnerForm({ initial, submitLabel, pending, onSubmit }: PartnerFormProps) {
  const { t } = useTranslation('adminSettings');
  const form = useForm<PartnerValues>({
    resolver: zodResolver(partnerFormSchema),
    defaultValues: initial ?? { name: '', url: '' },
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        void form.handleSubmit((value) => {
          onSubmit(value);
          if (!initial) form.reset();
        })(event);
      }}
    >
      <TextField
        label={t('name')}
        {...form.register('name')}
        error={form.formState.errors.name ? t('invalidPartner') : undefined}
      />
      <TextField
        label={t('url')}
        type="url"
        {...form.register('url')}
        error={form.formState.errors.url ? t('invalidPartner') : undefined}
      />
      <Button type="submit" variant="secondary" loading={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}
