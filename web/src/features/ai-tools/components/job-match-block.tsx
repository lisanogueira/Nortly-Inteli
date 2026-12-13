import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { JobMatch } from '../interfaces/ai-tools.interface';

export interface JobMatchBlockProps {
  jobMatch: JobMatch;
}

export function JobMatchBlock({ jobMatch }: JobMatchBlockProps) {
  const { t } = useTranslation('aiTools');
  return (
    <Card className="gap-3">
      <h3 className="text-t3 font-extrabold">{t('resume.result.jobMatch.title')}</h3>
      <p className="m-0 text-lead text-ink-2">
        {t('resume.result.jobMatch.coverage', { percent: jobMatch.keywordCoverage })}
      </p>
      {jobMatch.missingRequired.length > 0 ? (
        <div className="flex flex-col gap-2">
          <span className="text-lab font-bold">{t('resume.result.jobMatch.missing')}</span>
          <div className="flex flex-wrap gap-2">
            {jobMatch.missingRequired.map((term, index) => (
              <Chip key={`${term}-${index}`} tone="erro" className="[overflow-wrap:anywhere]">
                {term}
              </Chip>
            ))}
          </div>
        </div>
      ) : null}
      {jobMatch.termsToAdopt.length > 0 ? (
        <div className="flex flex-col gap-2">
          <span className="text-lab font-bold">{t('resume.result.jobMatch.adopt')}</span>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {jobMatch.termsToAdopt.map((pair, index) => (
              <li
                key={`${pair.from}-${pair.to}-${index}`}
                className="text-lead [overflow-wrap:anywhere] text-ink-2"
              >
                {t('resume.result.jobMatch.pair', { from: pair.from, to: pair.to })}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}
