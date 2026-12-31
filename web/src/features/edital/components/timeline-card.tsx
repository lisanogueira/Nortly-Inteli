import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Callout } from '@/shared/ui/callout';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { TimelineRow } from '../hooks/use-edital-page';

const dotClass = { past: 'bg-control', current: 'bg-teal-deep', future: 'bg-violet-deep' } as const;

export function TimelineCard({ rows, estimated }: { rows: TimelineRow[]; estimated: boolean }) {
  const { t } = useTranslation('edital');
  return (
    <Card padding="lg">
      <h2 className="m-0 text-t3 font-extrabold">
        {estimated ? t('timeline.estimateTitle') : t('timeline.title')}
      </h2>
      <Callout icon="calendar" tone="violet">
        {estimated ? t('timeline.estimateNote') : t('timeline.note')}
      </Callout>
      <ol className="m-0 flex list-none flex-col gap-3 p-0 md:gap-4">
        {rows.map((row) => (
          <li key={row.id} className="flex items-start gap-3">
            <span className={cn('mt-1.5 size-3 flex-none rounded-full', dotClass[row.status])} />
            <div className="flex flex-1 flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-body font-extrabold">
                  {t(`timeline.steps.${row.id}.title`)}
                </span>
                {row.status === 'current' ? <Chip tone="teal">{t('timeline.now')}</Chip> : null}
              </div>
              <span className="text-sm font-bold text-ink-2">{row.range}</span>
              <span className="hidden text-sm text-ink-2 md:block">
                {t(`timeline.steps.${row.id}.body`)}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
