import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { cardVariants } from '@/shared/ui/card-variants';
import { IconTile } from '@/shared/ui/icon-tile';

export interface CompletedNextStepsProps {
  aiMonthlyLimit: number;
}

export function CompletedNextSteps({ aiMonthlyLimit }: CompletedNextStepsProps) {
  const { t } = useTranslation('trail');
  const usage = t('completed.next.usage', { count: aiMonthlyLimit });
  const cardClass = cn(cardVariants(), 'flex-1 gap-2.5');
  return (
    <div>
      <h2 className="mb-3 text-t2 font-extrabold">{t('completed.next.title')}</h2>
      <div className="flex flex-col gap-5 md:flex-row">
        <Link to="/ia/curriculo" className={cardClass}>
          <IconTile icon="document" tone="azulTint" iconSize={24} />
          <span className="text-t3 font-extrabold">{t('completed.next.resume')}</span>
          <span className="text-sm text-muted">{usage}</span>
        </Link>
      </div>
    </div>
  );
}
