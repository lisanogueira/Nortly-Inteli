import { useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { TextField } from '@/shared/ui/text-field';
import type { DraftDocument } from '../interfaces/draft.interface';
import { AreaField } from './editor-fields';

export type StringListName = 'dayToDay' | `stages.${number}.tasks.${number}.reading`;

export function StringListEditor({
  form,
  name,
  label,
  addLabel,
  multiline = false,
}: {
  form: UseFormReturn<DraftDocument>;
  name: StringListName;
  label: string;
  addLabel: string;
  multiline?: boolean;
}) {
  const { t } = useTranslation('adminTrails');
  const items = useWatch({ control: form.control, name });
  const write = (next: string[]) => {
    form.setValue(name, next, { shouldDirty: true });
  };
  return (
    <div className="flex flex-col gap-3">
      <span className="text-lab font-bold">{label}</span>
      {items.map((item, index) => (
        <div key={index} className="flex items-end gap-3">
          {multiline ? (
            <AreaField
              className="flex-1"
              label={t('itemNumber', { number: index + 1 })}
              value={item}
              onChange={(event) => {
                write(items.map((current, at) => (at === index ? event.target.value : current)));
              }}
            />
          ) : (
            <TextField
              className="flex-1"
              label={t('itemNumber', { number: index + 1 })}
              value={item}
              onChange={(event) => {
                write(items.map((current, at) => (at === index ? event.target.value : current)));
              }}
            />
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              write(items.filter((_, at) => at !== index));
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
          write([...items, '']);
        }}
      >
        {addLabel}
      </Button>
    </div>
  );
}
