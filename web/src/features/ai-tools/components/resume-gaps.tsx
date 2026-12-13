import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import type { ResumeGap } from '../interfaces/ai-tools.interface';

export interface ResumeGapsProps {
  gaps: readonly ResumeGap[];
}

export function ResumeGaps({ gaps }: ResumeGapsProps) {
  const { t } = useTranslation('aiTools');
  if (gaps.length === 0) return null;
  return (
    <Card className="gap-3">
      <h3 className="text-t3 font-extrabold">{t('resume.result.gaps.title')}</h3>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {gaps.map((gap, index) => (
          <li
            key={`${gap.skill}-${index}`}
            className="flex flex-wrap items-center justify-between gap-2"
          >
            <span className="text-lead font-bold">{gap.skill}</span>
            {gap.stageId ? (
              <Link
                to="/etapas/$stageId"
                params={{ stageId: gap.stageId }}
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
              >
                {t('resume.result.gaps.study')}
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
    </Card>
  );
}
