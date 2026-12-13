import { useFieldArray, useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { emptyStage } from '../domain/draft-defaults';
import type { DraftDocument } from '../interfaces/draft.interface';
import { AreaField } from './editor-fields';
import { EditorStage } from './editor-stage';
import { StringListEditor } from './editor-string-list';

export function EditorForm({
  form,
  selected,
  onSelect,
}: {
  form: UseFormReturn<DraftDocument>;
  selected: number;
  onSelect: (index: number) => void;
}) {
  const { t } = useTranslation('adminTrails');
  const stages = useFieldArray({ control: form.control, name: 'stages' });
  const titles = useWatch({ control: form.control, name: 'stages' });
  const stageLabel = (title: string | undefined, index: number) =>
    title !== undefined && title.trim() !== '' ? title : t('stageNumber', { number: index + 1 });
  const current = Math.min(selected, stages.fields.length - 1);
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[280px_1fr]">
      <Card className="flex flex-col gap-4">
        <h2 className="text-t2 font-bold">{t('stages')}</h2>
        <p className="text-sm text-muted">{t('stageBonus')}</p>
        {stages.fields.map((field, index) => (
          <Button
            key={field.id}
            variant={current === index ? 'ink' : 'secondary'}
            className="h-auto min-h-16 justify-start text-left whitespace-normal"
            onClick={() => {
              onSelect(index);
            }}
          >
            {stageLabel(titles[index]?.title, index)}
          </Button>
        ))}
        <Button
          variant="ghost"
          onClick={() => {
            stages.append(emptyStage());
            onSelect(stages.fields.length);
          }}
        >
          {t('addStage')}
        </Button>
      </Card>
      <Card className="flex min-w-0 flex-col gap-5">
        <AreaField label={t('summary')} {...form.register('summary')} />
        <StringListEditor
          form={form}
          name="dayToDay"
          label={t('dayToDay')}
          addLabel={t('addDayToDay')}
        />
        {current >= 0 ? (
          <EditorStage
            key={stages.fields[current]?.id}
            form={form}
            stage={current}
            onRemoveStage={() => {
              stages.remove(current);
              onSelect(0);
            }}
          />
        ) : null}
      </Card>
    </div>
  );
}
