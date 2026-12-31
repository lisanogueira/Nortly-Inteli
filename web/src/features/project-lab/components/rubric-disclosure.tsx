import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/ui/icon';

export function RubricDisclosure() {
  const { t } = useTranslation('projectLab');
  return (
    <details className="group rounded-22 bg-teal-tint px-5 py-4 md:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-body font-extrabold text-ink">
        {t('rubric.short')}
        <Icon
          name="chevronRight"
          size={22}
          className="flex-none rotate-90 transition-transform group-open:-rotate-90"
        />
      </summary>
      <p className="mt-3 mb-0 text-body text-ink-2">{t('rubric.howTo')}</p>
      <p className="mt-3 mb-0 text-body text-ink-2">{t('rubric.body')}</p>
    </details>
  );
}
