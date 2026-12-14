import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';

export function RubricCard() {
  const { t } = useTranslation('projectLab');
  return (
    <Card padding="lg" tone="tealTint">
      <h2 className="m-0 text-t3 font-extrabold">{t('rubric.title')}</h2>
      <div className="flex flex-wrap gap-2">
        <Chip tone="teal">{`${t('competencies.colaboracao')} · 40`}</Chip>
        <Chip tone="azul">{`${t('competencies.comunicacao')} · 30`}</Chip>
        <Chip tone="violet">{`${t('competencies.pensamento-critico')} · 30`}</Chip>
      </div>
      <p className="m-0 text-body text-ink-2">{t('rubric.body')}</p>
      <p className="m-0 text-body text-ink-2">{t('rubric.howTo')}</p>
    </Card>
  );
}
