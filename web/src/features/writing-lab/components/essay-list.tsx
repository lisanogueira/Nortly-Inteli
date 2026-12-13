import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import type { EssaySummary } from '../interfaces/writing-lab.interface';

export interface EssayListProps {
  essays: EssaySummary[];
  promptTitle: (promptId: string) => string;
}

export function EssayList({ essays, promptTitle }: EssayListProps) {
  const { t } = useTranslation('writingLab');
  if (essays.length === 0) {
    return <p className="text-body text-ink-2">{t('list.empty')}</p>;
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {essays.map((essay) => (
        <Card key={essay.id} padding="sm" className="flex-row items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-body font-extrabold">{essay.title}</span>
            {essay.title === promptTitle(essay.promptId) ? null : (
              <span className="text-sm text-muted">{promptTitle(essay.promptId)}</span>
            )}
            <span className="text-sm text-ink-2">
              {t('list.versions', { count: essay.versionCount })}
              {essay.lastWordCount === null
                ? null
                : ` · ${t('list.words', { count: essay.lastWordCount })}`}
            </span>
          </div>
          <Link
            to="/redacao/$essayId"
            params={{ essayId: essay.id }}
            className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
          >
            {t('list.open')}
          </Link>
        </Card>
      ))}
    </div>
  );
}
