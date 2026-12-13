import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatePanel } from '@/shared/ui/state-panel';
import { AtsChecklist } from '../components/ats-checklist';
import { BackToTools } from '../components/back-to-tools';
import { JobMatchBlock } from '../components/job-match-block';
import { ResumeGaps } from '../components/resume-gaps';
import { ScoreBlock } from '../components/score-block';
import { SuggestionList } from '../components/suggestion-card';
import { useResumeResultPage } from '../hooks/use-resume-result-page';

export function ResumeResultPage() {
  const { t } = useTranslation('aiTools');
  const page = useResumeResultPage();
  const kicker = t('resume.resultKicker');
  const title = t('resume.resultTitle');

  if (page.status === 'loading') {
    return (
      <AppPage kicker={kicker} title={title} back={<BackToTools />}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <Skeleton className="h-[420px] rounded-28 lg:w-[380px] lg:flex-none" />
          <div className="flex flex-1 flex-col gap-4">
            <Skeleton className="h-[186px] rounded-28" />
            <Skeleton className="h-[186px] rounded-28" />
          </div>
        </div>
      </AppPage>
    );
  }
  if (page.status === 'error') {
    return (
      <AppPage kicker={kicker} title={title} back={<BackToTools />}>
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('error.title')}
          description={t('error.body')}
          actionLabel={t('error.retry')}
          onAction={page.retry}
        />
      </AppPage>
    );
  }
  if (page.status === 'empty') {
    return (
      <AppPage kicker={kicker} title={title} back={<BackToTools />}>
        <StatePanel
          icon="document"
          tone="azulTint"
          title={t('resume.result.emptyTitle')}
          description={t('resume.result.emptyBody')}
        >
          <Link to="/ia/curriculo" className={buttonVariants()}>
            {t('resume.result.emptyAction')}
          </Link>
        </StatePanel>
      </AppPage>
    );
  }
  return (
    <AppPage kicker={kicker} title={title} back={<BackToTools />}>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <ScoreBlock
          tone="teal"
          kicker={t('resume.result.score')}
          score={page.analysis.score}
          caption={t('scoreCaption')}
          title={page.summary.title}
          body={page.summary.body}
          {...(page.evolution ? { note: page.evolution } : {})}
          className="lg:w-[380px]"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <SuggestionList suggestions={page.analysis.suggestions} className="flex flex-col gap-4" />
          {page.analysis.jobMatch ? <JobMatchBlock jobMatch={page.analysis.jobMatch} /> : null}
          <ResumeGaps gaps={page.analysis.gaps} />
          <AtsChecklist checks={page.analysis.atsChecks} />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-6">
        <p className="flex items-center gap-2.5 text-sm text-muted">
          <Icon name="shield" size={20} />
          {t('resume.result.deleted')}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link to="/ia/curriculo" className={buttonVariants()}>
          {t('resume.result.another')}
        </Link>
      </div>
    </AppPage>
  );
}
