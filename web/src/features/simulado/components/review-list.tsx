import { useTranslation } from 'react-i18next';
import { MathText } from '@/shared/ui/math-text';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { ReviewItem } from '../interfaces/simulado.interface';

const letters = ['A', 'B', 'C', 'D', 'E'];

function statusOf(item: ReviewItem): 'discarded' | 'blank' | 'right' | 'wrong' {
  if (item.discarded) return 'discarded';
  if (item.choice === null) return 'blank';
  return item.choice === item.correct ? 'right' : 'wrong';
}

const toneByStatus = {
  discarded: 'neutral',
  blank: 'neutral',
  right: 'teal',
  wrong: 'erro',
} as const;

export function ReviewList({ items }: { items: ReviewItem[] }) {
  const { t } = useTranslation('simulado');
  return (
    <section className="flex flex-col gap-4">
      <h2 className="m-0 text-t2 font-extrabold">{t('report.review')}</h2>
      {items.map((item, index) => {
        const status = statusOf(item);
        return (
          <Card key={item.id} padding="md">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lab font-bold text-ink-2">
                {t('report.reviewHeader', { number: index + 1, block: item.block })}
              </span>
              <Chip tone="violet">{t(`areas.${item.area}`)}</Chip>
              <Chip tone={toneByStatus[status]}>{t(`report.status.${status}`)}</Chip>
            </div>
            <p className="m-0 text-body">
              <MathText text={item.prompt} />
            </p>
            <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
              {item.options.map((option, optionIndex) => (
                <li
                  key={option}
                  className={cn(
                    'rounded-12 px-3 py-1.5',
                    optionIndex === item.correct ? 'bg-teal-tint font-bold' : '',
                    optionIndex === item.choice && optionIndex !== item.correct
                      ? 'bg-erro-tint'
                      : '',
                  )}
                >
                  {`${letters[optionIndex] ?? ''}) `}
                  <MathText text={option} />
                </li>
              ))}
            </ul>
            <p className="m-0 text-sm text-ink-2">
              <MathText text={item.explanation} />
            </p>
          </Card>
        );
      })}
    </section>
  );
}
