import { useFieldArray, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { TextField } from '@/shared/ui/text-field';
import { emptyCertification, emptyMaterial } from '../domain/draft-defaults';
import { toNullableText, toNumber } from '../domain/form-values';
import type { DraftDocument } from '../interfaces/draft.interface';
import { CheckField, SelectField } from './editor-fields';

const kinds = ['video', 'course', 'article'] as const;
const prices = ['free', 'paid'] as const;

export function EditorMaterials({
  form,
  stage,
}: {
  form: UseFormReturn<DraftDocument>;
  stage: number;
}) {
  const { t } = useTranslation('adminTrails');
  const base = `stages.${stage}` as const;
  const materials = useFieldArray({ control: form.control, name: `${base}.materials` });
  const certifications = useFieldArray({ control: form.control, name: `${base}.certifications` });
  return (
    <div className="flex flex-col gap-5">
      <h3 className="text-t3 font-bold">{t('materials')}</h3>
      {materials.fields.map((field, index) => (
        <section key={field.id} className="flex flex-col gap-4 rounded-20 bg-sunken p-5">
          <TextField
            label={t('materialTitle')}
            {...form.register(`${base}.materials.${index}.title`)}
          />
          <div className="grid gap-4 md:grid-cols-2">
            <SelectField label={t('kind')} {...form.register(`${base}.materials.${index}.kind`)}>
              {kinds.map((kind) => (
                <option key={kind} value={kind}>
                  {t(`materialKind.${kind}`)}
                </option>
              ))}
            </SelectField>
            <SelectField label={t('price')} {...form.register(`${base}.materials.${index}.price`)}>
              {prices.map((price) => (
                <option key={price} value={price}>
                  {t(`priceKind.${price}`)}
                </option>
              ))}
            </SelectField>
            <TextField
              label={t('durationMinutes')}
              type="number"
              {...form.register(`${base}.materials.${index}.durationMinutes`, {
                setValueAs: toNumber,
              })}
            />
            <TextField
              label={t('source')}
              {...form.register(`${base}.materials.${index}.source`)}
            />
          </div>
          <TextField
            label={t('url')}
            type="url"
            {...form.register(`${base}.materials.${index}.url`)}
          />
          <TextField
            label={t('partnerId')}
            {...form.register(`${base}.materials.${index}.partnerId`, {
              setValueAs: toNullableText,
            })}
          />
          <CheckField
            label={t('affiliate')}
            {...form.register(`${base}.materials.${index}.affiliate`)}
          />
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => {
              materials.remove(index);
            }}
          >
            {t('removeMaterial')}
          </Button>
        </section>
      ))}
      <Button
        variant="secondary"
        size="sm"
        className="self-start"
        onClick={() => {
          materials.append(emptyMaterial());
        }}
      >
        {t('addMaterial')}
      </Button>
      <h3 className="text-t3 font-bold">{t('certifications')}</h3>
      {certifications.fields.map((field, index) => (
        <section key={field.id} className="flex flex-col gap-4 rounded-20 bg-sunken p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              label={t('certName')}
              {...form.register(`${base}.certifications.${index}.name`)}
            />
            <TextField
              label={t('issuer')}
              {...form.register(`${base}.certifications.${index}.issuer`)}
            />
            <SelectField
              label={t('price')}
              {...form.register(`${base}.certifications.${index}.price`)}
            >
              {prices.map((price) => (
                <option key={price} value={price}>
                  {t(`priceKind.${price}`)}
                </option>
              ))}
            </SelectField>
            <TextField
              label={t('url')}
              type="url"
              {...form.register(`${base}.certifications.${index}.url`)}
            />
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => {
              certifications.remove(index);
            }}
          >
            {t('removeCertification')}
          </Button>
        </section>
      ))}
      <Button
        variant="secondary"
        size="sm"
        className="self-start"
        onClick={() => {
          certifications.append(emptyCertification());
        }}
      >
        {t('addCertification')}
      </Button>
    </div>
  );
}
