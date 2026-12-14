import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { Challenge } from '../interfaces/project-lab.interface';

export function ChallengeBrief({ challenge }: { challenge: Challenge }) {
  const { t } = useTranslation('projectLab');
  return (
    <Card padding="lg">
      <Chip tone="neutral" className="self-start">
        {challenge.theme}
      </Chip>
      <section className="flex flex-col gap-1">
        <h2 className="m-0 text-lab font-bold text-ink-2">{t('brief.context')}</h2>
        <p className="m-0 text-body">{challenge.context}</p>
      </section>
      <section className="flex flex-col gap-1">
        <h2 className="m-0 text-lab font-bold text-ink-2">{t('brief.task')}</h2>
        <p className="m-0 text-body font-bold">{challenge.task}</p>
      </section>
      <section className="flex flex-col gap-1">
        <h2 className="m-0 text-lab font-bold text-ink-2">{t('brief.constraints')}</h2>
        <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-body">
          {challenge.constraints.map((constraint) => (
            <li key={constraint}>{constraint}</li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-1">
        <h2 className="m-0 text-lab font-bold text-ink-2">{t('brief.deliverable')}</h2>
        <p className="m-0 text-body">{challenge.deliverable}</p>
      </section>
    </Card>
  );
}
