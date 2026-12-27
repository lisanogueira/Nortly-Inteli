import { useTranslation } from 'react-i18next';
import type { TrailCompletion } from '../interfaces/trail.interface';

export interface CompletedHeroProps {
  completion: TrailCompletion;
}

export function CompletedHero({ completion }: CompletedHeroProps) {
  const { t } = useTranslation('trail');
  return (
    <section className="relative flex flex-none items-center gap-10 rounded-28 bg-brasa p-12 text-ink pop-ink">
      <div className="relative flex max-w-[640px] flex-col gap-3">
        <span className="text-kick font-bold">{completion.career.name}</span>
        <h2 className="font-display text-hero font-black tracking-[-0.02em]">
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
