import { useTranslation } from 'react-i18next';
import type { TrailCompletion } from '../interfaces/trail.interface';

export interface CompletedHeroProps {
  completion: TrailCompletion;
}

export function CompletedHero({ completion }: CompletedHeroProps) {
  const { t } = useTranslation('trail');
  return (
    <section className="relative flex flex-none items-center gap-10 overflow-hidden rounded-28 bg-brasa p-12 text-ink">
      <svg
        viewBox="0 0 300 200"
        width="300"
        height="200"
        aria-hidden="true"
        className="absolute top-[30px] right-[30px] hidden lg:block"
      >
        <circle cx="190" cy="90" r="80" className="fill-violet" />
        <rect
          x="40"
          y="80"
          width="100"
          height="100"
          rx="34"
          transform="rotate(-10 90 130)"
          className="fill-surface opacity-70"
        />
      </svg>
      <div className="relative flex max-w-[640px] flex-col gap-3">
        <span className="text-kick font-bold">{completion.career.name}</span>
        <h2 className="text-hero font-extrabold tracking-[-0.02em]">
          {t('completed.hero.title', { career: completion.career.name })}
        </h2>
        <p className="text-lead">
          {t('completed.hero.body', {
            stages: t('completed.hero.stages', { count: completion.stagesCount }),
            tasks: t('completed.hero.tasks', { count: completion.tasksCount }),
          })}
        </p>
      </div>
    </section>
  );
}
