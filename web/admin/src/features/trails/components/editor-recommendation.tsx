import { useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { TextField } from '@/shared/ui/text-field';
import type { DraftDocument } from '../interfaces/draft.interface';
import { AreaField } from './editor-fields';

export function EditorRecommendation({
  form,
  stage,
}: {
  form: UseFormReturn<DraftDocument>;
  stage: number;
}) {
  const { t } = useTranslation('adminTrails');
  const base = `stages.${stage}.recommendation` as const;
  const current = useWatch({ control: form.control, name: base });
  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-t3 font-bold">{t('recommendation')}</h3>
      {current ? (
        <section className="flex flex-col gap-4 rounded-20 bg-sunken p-5">
          <TextField label={t('recommendationMentor')} {...form.register(`${base}.mentorId`)} />
          <TextField
            label={t('recommendationMaterial')}
            {...form.register(`${base}.materialTitle`)}
          />
          <AreaField label={t('quote')} {...form.register(`${base}.quote`)} />
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => {
              form.setValue(base, null, { shouldDirty: true });
            }}
          >
            {t('removeRecommendation')}
          </Button>
        </section>
      ) : (
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          onClick={() => {
            form.setValue(
              base,
              { mentorId: '', materialTitle: '', quote: '' },
              { shouldDirty: true },
            );
          }}
        >
          {t('addRecommendation')}
        </Button>
      )}
    </div>
  );
}
