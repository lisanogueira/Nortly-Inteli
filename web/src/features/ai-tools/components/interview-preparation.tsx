import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { CheckList } from './check-list';

export interface InterviewPreparationProps {
  onNext: () => void;
  onBack: () => void;
}

export function InterviewPreparation({ onNext, onBack }: InterviewPreparationProps) {
  const { t } = useTranslation('aiTools');
  const tips = [
    t('interview.preparation.quiet'),
    t('interview.preparation.close'),
    t('interview.preparation.breathe'),
  ];
  return (
    <Card className="max-w-[860px] gap-4">
      <h2 className="text-t2 font-extrabold">{t('interview.preparation.title')}</h2>
      <CheckList items={tips} size="lg" />
      <p className="text-sm text-muted">{t('interview.preparation.privacy')}</p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={onNext}>{t('interview.preparation.continue')}</Button>
        <Button variant="secondary" onClick={onBack}>
          {t('interview.back')}
        </Button>
      </div>
    </Card>
  );
}
