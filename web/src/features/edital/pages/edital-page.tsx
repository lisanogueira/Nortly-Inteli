import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { Callout } from '@/shared/ui/callout';
import { ProgressBar } from '@/shared/ui/progress-bar';
import { ChecklistCard } from '../components/checklist-card';
import { TimelineCard } from '../components/timeline-card';
import { useEditalPage } from '../hooks/use-edital-page';

export function EditalPage() {
  const { t } = useTranslation('edital');
  const page = useEditalPage();
  const progressLabel = t('checklist.progress', { done: page.done, total: page.total });
  return (
    <AppPage kicker={t('kicker')} title={t('title')} lead={t('lead')}>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section className="flex flex-col gap-3 md:gap-4">
          <h2 className="m-0 text-t3 font-extrabold">{t('checklist.title')}</h2>
          <span className="text-sm font-bold text-ink-2">{progressLabel}</span>
          <ProgressBar value={Math.round((page.done / page.total) * 100)} label={progressLabel} />
          {page.groups.map((group, index) => (
            <ChecklistCard
              key={group.id}
              group={group}
              defaultOpen={index === 0}
              isChecked={page.isChecked}
              onToggle={page.toggle}
            />
          ))}
          <Callout icon="info" tone="neutral">
            {t('checklist.disclaimer')}
          </Callout>
        </section>
        <TimelineCard rows={page.rows} estimated={page.estimated} />
      </div>
    </AppPage>
  );
}
