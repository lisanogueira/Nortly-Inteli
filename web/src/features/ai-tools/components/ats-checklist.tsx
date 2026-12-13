import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';
import { cn } from '@/shared/lib/cn';
import type { AtsCheck } from '../interfaces/ai-tools.interface';

export interface AtsChecklistProps {
  checks: readonly AtsCheck[];
}

export function AtsChecklist({ checks }: AtsChecklistProps) {
  const { t } = useTranslation('aiTools');
  if (checks.length === 0) return null;
  return (
    <Card className="gap-3">
      <h3 className="text-t3 font-extrabold">{t('resume.result.ats.title')}</h3>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {checks.map((check) => (
          <li key={check.id} className="flex items-start gap-2.5">
            <span
              className={cn('mt-0.5 flex-none', check.ok ? 'text-teal-deep' : 'text-erro-deep')}
            >
              <Icon name={check.ok ? 'check' : 'warning'} size={20} />
            </span>
            <span className="min-w-0 text-lead text-ink-2">{check.message}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
