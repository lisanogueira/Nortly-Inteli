import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { TextField } from '@/shared/ui/text-field';
import type { NoticeValues } from '../interfaces/settings.interface';
import { noticeFormSchema } from '../schemas/settings-form.schema';

interface NoticeFormProps {
  initial?: NoticeValues;
  submitLabel: string;
  pending: boolean;
  onSubmit: (value: NoticeValues) => void;
}

export function NoticeForm({ initial, submitLabel, pending, onSubmit }: NoticeFormProps) {
  const { t } = useTranslation('adminSettings');
  const form = useForm<NoticeValues>({
    resolver: zodResolver(noticeFormSchema),
    defaultValues: initial ?? { title: '', text: '' },
  });
  const values = useWatch({ control: form.control });
  const { errors } = form.formState;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          void form.handleSubmit((value) => {
            onSubmit(value);
            if (!initial) form.reset();
          })(event);
        }}
      >
        <TextField
          label={t('noticeTitle')}
          {...form.register('title')}
          error={errors.title ? t('invalidNotice') : undefined}
        />
        <label className="flex flex-col gap-2 font-bold">
          <span>{t('noticeText')}</span>
          <textarea
            className="min-h-28 rounded-16 border-2 border-control bg-surface p-4 font-normal"
            {...form.register('text')}
            aria-invalid={Boolean(errors.text)}
          />
        </label>
        {errors.text ? (
          <p role="alert" className="text-sm text-erro-deep">
            {t('invalidNotice')}
          </p>
        ) : null}
        <div>
          <Button type="submit" loading={pending}>
            {submitLabel}
          </Button>
        </div>
      </form>
      <section className="flex flex-col gap-3 rounded-28 bg-sunken p-6">
        <h3 className="text-kick font-bold">{t('preview')}</h3>
        <div className="flex flex-col gap-2 rounded-20 bg-surface p-5">
          <strong className="break-words">{values.title}</strong>
          <p className="break-words text-ink-2">{values.text}</p>
        </div>
      </section>
    </div>
  );
}
