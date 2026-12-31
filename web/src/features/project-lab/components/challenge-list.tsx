import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { cardVariants } from '@/shared/ui/card-variants';
import { Icon } from '@/shared/ui/icon';
import type { Challenge } from '../interfaces/project-lab.interface';

export function ChallengeList({ challenges }: { challenges: Challenge[] }) {
  const { t } = useTranslation('projectLab');
  return (
    <section className="flex flex-col gap-3">
      <h2 className="m-0 text-t3 font-extrabold">{t('challenges.title')}</h2>
      <div className="grid gap-3 md:grid-cols-2 md:gap-4">
        {challenges.map((challenge) => (
          <Link
            key={challenge.id}
            to="/projeto/$challengeId"
            params={{ challengeId: challenge.id }}
            data-card=""
            className={cn(cardVariants(), 'flex-row items-center gap-3 hover:bg-sunken')}
          >
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-sm font-bold text-violet-deep">{challenge.theme}</span>
              <span className="text-t4 font-extrabold">{challenge.title}</span>
              <span className="hidden text-body text-ink-2 md:block">{challenge.task}</span>
            </span>
            <Icon name="chevronRight" size={22} className="flex-none text-muted" />
          </Link>
        ))}
      </div>
    </section>
  );
}
