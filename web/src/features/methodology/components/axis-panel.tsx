import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Icon } from '@/shared/ui/icon';
import type { Axis, AxisTone } from '../domain/methodology-data';

const toneClasses: Record<AxisTone, { bar: string; tint: string; deep: string }> = {
  teal: { bar: 'bg-teal', tint: 'bg-teal-tint', deep: 'text-teal-deep' },
  violet: { bar: 'bg-violet', tint: 'bg-violet-tint', deep: 'text-violet-deep' },
  brasa: { bar: 'bg-brasa', tint: 'bg-brasa-tint', deep: 'text-brasa-deep' },
};

function ScoreSplit({ axis }: { axis: Axis }) {
  const { t } = useTranslation('methodology');
  const tone = toneClasses[axis.tone];
  const max = Math.max(...axis.score.map((part) => part.points));
  return (
    <section className="flex flex-col gap-3">
      <h3 className="m-0 text-lab font-extrabold">{t(`axes.${axis.id}.scoreTitle`)}</h3>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {axis.score.map((part) => (
          <li
            key={part.key}
            className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3"
          >
            <span className="truncate text-sm font-bold text-ink-2">
              {t(`axes.${axis.id}.score.${part.key}` as 'axes.prova.score.block1')}
            </span>
            <span className="h-3 overflow-hidden rounded-full bg-sunken">
              <span
                className={cn('block h-full rounded-full', tone.bar)}
                style={{ width: `${String(Math.round((part.points / max) * 100))}%` }}
              />
            </span>
            <span className="text-sm font-extrabold tabular-nums">
              {t(`axes.${axis.id}.scoreValue`, { points: part.points })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AxisPanel({ axis }: { axis: Axis }) {
  const { t } = useTranslation('methodology');
  const tone = toneClasses[axis.tone];
  return (
    <div
      key={axis.id}
      role="tabpanel"
      className="grid animate-sheet gap-5 rounded-28 bg-surface p-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-8"
    >
      <div className="flex flex-col gap-3">
        <h2 className="m-0 font-display text-t3 font-extrabold tracking-[-0.02em]">
          {t(`axes.${axis.id}.title`)}
        </h2>
        <p className="m-0 text-body text-ink-2">{t(`axes.${axis.id}.summary`)}</p>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {axis.facts.map((fact) => (
            <li key={fact} className="flex items-start gap-2.5 text-body">
              <span
                className={cn(
                  'mt-0.5 flex size-6 flex-none items-center justify-center rounded-full',
                  tone.tint,
                  tone.deep,
                )}
              >
                <Icon name="check" size={16} />
              </span>
              <span>{t(`axes.${axis.id}.facts.${fact}` as 'axes.prova.facts.blocks')}</span>
            </li>
          ))}
        </ul>
        <section className={cn('flex flex-col gap-1 rounded-22 px-4 py-3', tone.tint)}>
          <h3 className={cn('m-0 flex items-center gap-2 text-lab font-extrabold', tone.deep)}>
            <Icon name="sparkle" size={18} />
            {t('why')}
          </h3>
          <p className="m-0 text-sm text-ink">{t(`axes.${axis.id}.why`)}</p>
        </section>
      </div>
      <div className="flex flex-col gap-4">
        <ScoreSplit axis={axis} />
        <section className="flex flex-col gap-2">
          <h3 className="m-0 text-lab font-extrabold">{t('practice')}</h3>
          <div className="flex flex-wrap gap-2">
            {axis.practice.map((link) => (
              <Link
                key={link.key}
                to={link.to}
                className="inline-flex min-h-10 items-center gap-2 rounded-16 bg-sunken px-3.5 text-sm font-bold text-ink no-underline hover:bg-line"
              >
                {t(`axes.${axis.id}.practiceLinks.${link.key}` as 'axes.prova.practiceLinks.trail')}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
