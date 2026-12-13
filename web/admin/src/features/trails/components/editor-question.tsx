import { useFieldArray, useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { TextField } from '@/shared/ui/text-field';
import type { DraftDocument } from '../interfaces/draft.interface';
import { AreaField } from './editor-fields';

export function EditorQuestion({
  form,
  stage,
  task,
  question,
}: {
  form: UseFormReturn<DraftDocument>;
  stage: number;
  task: number;
  question: number;
}) {
  const { t } = useTranslation('adminTrails');
  const base = `stages.${stage}.tasks.${task}.questions.${question}` as const;
  const options = useFieldArray({ control: form.control, name: `${base}.options` });
  const values = useWatch({ control: form.control, name: `${base}.options` });
  const markCorrect = (selected: number) => {
    values.forEach((_, index) => {
      form.setValue(`${base}.options.${index}.correct`, index === selected, { shouldDirty: true });
    });
  };
  return (
    <fieldset className="flex flex-col gap-3 rounded-20 bg-surface p-4">
      <legend className="px-2 font-bold">{t('questionNumber', { number: question + 1 })}</legend>
      <TextField label={t('prompt')} {...form.register(`${base}.prompt`)} />
      <AreaField label={t('explanation')} {...form.register(`${base}.explanation`)} />
      {options.fields.map((field, index) => (
        <div key={field.id} className="flex items-end gap-3">
          <input
            type="radio"
            className="mb-4 h-6 w-6 accent-teal-deep"
            name={`${base}.correct`}
            aria-label={t('correctOption', { number: index + 1 })}
            checked={values[index]?.correct ?? false}
            onChange={() => {
              markCorrect(index);
            }}
          />
          <TextField
            className="flex-1"
            label={t('optionNumber', { number: index + 1 })}
            {...form.register(`${base}.options.${index}.label`)}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              options.remove(index);
            }}
          >
            {t('remove')}
          </Button>
        </div>
      ))}
      <Button
        variant="secondary"
        size="sm"
        className="self-start"
        onClick={() => {
          options.append({ label: '', correct: false });
        }}
      >
        {t('addOption')}
      </Button>
    </fieldset>
  );
}
