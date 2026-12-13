import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { cardVariants } from '@/shared/ui/card-variants';
import { IconTile } from '@/shared/ui/icon-tile';

export function CompletedNextSteps() {
  const { t } = useTranslation('trail');
  const cardClass = cn(cardVariants(), 'flex-1 gap-2.5');
  return (
    <div>
      <h2 className="mb-3 text-t2 font-extrabold">{t('completed.next.title')}</h2>
      <div className="flex flex-col gap-5 md:flex-row">
        <Link to="/redacao" className={cardClass}>
          <IconTile icon="edit" tone="violetTint" iconSize={24} />
          <span className="text-t3 font-extrabold">{t('completed.next.writing')}</span>
          <span className="text-sm text-muted">{t('completed.next.writingBody')}</span>
        </Link>
        <Link to="/edital" className={cardClass}>
          <IconTile icon="calendar" tone="tealTint" iconSize={24} />
          <span className="text-t3 font-extrabold">{t('completed.next.edital')}</span>
          <span className="text-sm text-muted">{t('completed.next.editalBody')}</span>
        </Link>
      </div>
    </div>
  );
}
