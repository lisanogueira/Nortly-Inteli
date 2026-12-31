import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { cn } from '@/shared/lib/cn';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatePanel } from '@/shared/ui/state-panel';
import { EssayList } from '../components/essay-list';
import { PromptCard } from '../components/prompt-card';
import { PromptGeneratorCard } from '../components/prompt-generator-card';
import { useWritingLabPage } from '../hooks/use-writing-lab-page';

export function WritingLabPage() {
  const { t } = useTranslation('writingLab');
  const state = useWritingLabPage();
  const shell = { kicker: t('kicker'), title: t('title'), lead: t('lead') };

  if (state.status === 'loading') {
    return (
      <AppPage {...shell}>
        <Skeleton className="h-64 w-full rounded-28" />
      </AppPage>
    );
  }
  if (state.status === 'error') {
    return (
      <AppPage {...shell}>
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('errors.title')}
          description={t('errors.body')}
          actionLabel={t('errors.retry')}
          onAction={state.retry}
        />
      </AppPage>
    );
  }
  return (
    <AppPage {...shell}>
      <section
        className={cn(
          'flex-col gap-3 md:flex md:gap-4',
          state.essays.length === 0 ? 'hidden' : 'flex',
        )}
      >
        <h2 className="m-0 text-t3 font-extrabold md:text-t2">{t('list.mine')}</h2>
        <EssayList essays={state.essays} promptTitle={state.promptTitle} />
      </section>
      <section className="flex flex-col gap-3 md:mt-10 md:gap-4">
        <h2 className="m-0 text-t3 font-extrabold md:text-t2">{t('prompts.title')}</h2>
        <p className="m-0 hidden text-lead text-ink-2 md:block">{t('prompts.lead')}</p>
        <PromptGeneratorCard loading={state.generating} onGenerate={state.generate} />
        <div className="grid items-start gap-3 md:gap-6 lg:grid-cols-2">
          {state.prompts.map((prompt) => (
            <PromptCard
              key={prompt.id}
              prompt={prompt}
              loading={state.startingId === prompt.id}
              disabled={state.startingId !== null}
              onStart={() => {
                state.start(prompt.id);
              }}
            />
          ))}
        </div>
      </section>
      <Card className="flex-row flex-wrap items-center justify-between gap-4 md:mt-10 md:p-8">
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1">
          <h2 className="m-0 text-t3 font-extrabold">{t('portfolio.title')}</h2>
          <p className="m-0 text-body text-ink-2">{t('portfolio.body')}</p>
        </div>
        <Link to="/extracurriculares" className={buttonVariants({ variant: 'secondary' })}>
          {t('portfolio.open')}
        </Link>
      </Card>
    </AppPage>
  );
}
