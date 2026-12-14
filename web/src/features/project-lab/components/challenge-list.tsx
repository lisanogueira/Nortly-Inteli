import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { Challenge } from '../interfaces/project-lab.interface';

export function ChallengeList({ challenges }: { challenges: Challenge[] }) {
  const { t } = useTranslation('projectLab');
  return (
    <section className="flex flex-col gap-3">
      <h2 className="m-0 text-t3 font-extrabold">{t('challenges.title')}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {challenges.map((challenge) => (
          <Card key={challenge.id} padding="lg">
            <Chip tone="neutral" className="self-start">
              {challenge.theme}
            </Chip>
            <h3 className="m-0 text-t4 font-extrabold">{challenge.title}</h3>
            <p className="m-0 text-body text-ink-2">{challenge.task}</p>
            <Link
              to="/projeto/$challengeId"
              params={{ challengeId: challenge.id }}
              className={buttonVariants({
                variant: 'secondary',
                size: 'sm',
                className: 'self-start',
              })}
            >
              {t('challenges.open')}
            </Link>
          </Card>
        ))}
      </div>
    </section>
  );
}
