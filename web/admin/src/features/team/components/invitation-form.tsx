import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { TextField } from '@/shared/ui/text-field';
import type { InvitationValues } from '../interfaces/team.interface';
import { invitationFormSchema } from '../schemas/team.schema';

const invitationRoles = ['reviewer', 'founder'] as const;

interface InvitationFormProps {
  pending: boolean;
  onSubmit: (value: InvitationValues) => void;
  onCancel: () => void;
}

export function InvitationForm({ pending, onSubmit, onCancel }: InvitationFormProps) {
  const { t } = useTranslation('adminTeam');
  const form = useForm<InvitationValues>({
    resolver: zodResolver(invitationFormSchema),
    defaultValues: { email: '', role: 'reviewer' },
  });
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        void form.handleSubmit(onSubmit)(event);
      }}
    >
      <TextField
        type="email"
        label={t('email')}
        {...form.register('email')}
        error={form.formState.errors.email ? t('invalid') : undefined}
      />
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-bold">{t('role')}</legend>
        {invitationRoles.map((role) => (
          <label key={role} className="flex items-start gap-3 rounded-20 bg-sunken p-4">
            <input type="radio" value={role} {...form.register('role')} />
            <span>
              <strong>{t(role)}</strong>
              <span className="block text-sm text-muted">{t(`${role}Lead`)}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <p className="text-sm text-muted">{t('expiry')}</p>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" disabled={pending} onClick={onCancel}>
          {t('cancel')}
        </Button>
        <Button type="submit" loading={pending}>
          {t('send')}
        </Button>
      </div>
    </form>
  );
}
