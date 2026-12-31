import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { IconTile } from '@/shared/ui/icon-tile';

export interface PromptGeneratorCardProps {
  loading: boolean;
  onGenerate: () => void;
}

export function PromptGeneratorCard({ loading, onGenerate }: PromptGeneratorCardProps) {
  const { t } = useTranslation('writingLab');
  return (
    <Card tone="azulTint" padding="md" className="md:flex-row md:items-center">
      <span className="hidden md:block">
        <IconTile icon="sparkle" tone="white" size="lg" iconSize={26} />
      </span>
      <div className="flex flex-1 flex-col gap-1">
        <h3 className="m-0 text-body font-extrabold">{t('generator.title')}</h3>
        <p className="m-0 hidden text-sm text-ink-2 md:block">{t('generator.body')}</p>
      </div>
      <Button loading={loading} onClick={onGenerate} className="w-full md:w-auto">
        {t('generator.action')}
      </Button>
    </Card>
  );
}
