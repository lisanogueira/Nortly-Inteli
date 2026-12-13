import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';

export interface RulesCardProps {
  resumeLabel: boolean;
  loading: boolean;
  onStart: () => void;
}

const ruleKeys = ['blocks', 'discard', 'penalty', 'adaptive', 'noBack', 'time', 'tools'] as const;

export function RulesCard({ resumeLabel, loading, onStart }: RulesCardProps) {
  const { t } = useTranslation('simulado');
  return (
    <Card padding="lg">
      <h2 className="m-0 text-t3 font-extrabold">{t('rules.title')}</h2>
      <ul className="m-0 flex list-disc flex-col gap-2 pl-5 text-body text-ink-2">
        {ruleKeys.map((key) => (
          <li key={key}>{t(`rules.items.${key}`)}</li>
        ))}
      </ul>
      <p className="m-0 text-sm text-muted">{t('rules.estimate')}</p>
      <Button className="self-start" loading={loading} onClick={onStart}>
        {t(resumeLabel ? 'rules.resume' : 'rules.start')}
      </Button>
    </Card>
  );
}
