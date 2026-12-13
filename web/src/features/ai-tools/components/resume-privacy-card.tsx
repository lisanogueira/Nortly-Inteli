import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';

export interface ResumePrivacyCardProps {
  className?: string;
}

export function ResumePrivacyCard({ className }: ResumePrivacyCardProps) {
  const { t } = useTranslation('aiTools');
  return (
    <Card className={cn('gap-2.5', className)}>
      <Icon name="shield" size={30} className="text-azul-deep" />
      <h3 className="text-t3 font-extrabold">{t('resume.privacy.title')}</h3>
      <p className="text-lead text-ink-2">{t('resume.privacy.body')}</p>
    </Card>
  );
}
