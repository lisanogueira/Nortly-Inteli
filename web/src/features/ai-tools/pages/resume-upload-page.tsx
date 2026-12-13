import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatePanel } from '@/shared/ui/state-panel';
import { BackToTools } from '../components/back-to-tools';
import { FileErrorPanel } from '../components/file-error-panel';
import { ProcessingPanel } from '../components/processing-panel';
import { ResumeFormCard } from '../components/resume-form-card';
import { ResumePrivacyCard } from '../components/resume-privacy-card';
import { UsageLimitPanel } from '../components/usage-limit-panel';
import { useResumeUploadPage } from '../hooks/use-resume-upload-page';

export function ResumeUploadPage() {
  const { t } = useTranslation('aiTools');
  const page = useResumeUploadPage();
  const kicker = t('resume.kicker');
  const title = t('resume.title');

  if (page.status === 'processing') {
    return (
      <AppPage kicker={kicker} title={title} back={<BackToTools />}>
        <ProcessingPanel
          title={t('resume.processing.title')}
          description={t('resume.processing.body')}
          progress={page.progress}
          progressLabel={t('resume.processing.progress')}
          className="max-w-[820px]"
        />
      </AppPage>
    );
  }
  if (page.status === 'loading') {
    return (
      <AppPage kicker={kicker} title={title} back={<BackToTools />}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <Skeleton className="h-[560px] rounded-28 lg:flex-[1.4]" />
          <Skeleton className="h-48 rounded-28 lg:flex-1" />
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
  if (page.status === 'fileError') {
    return (
      <AppPage kicker={kicker} title={title} back={<BackToTools />}>
        <FileErrorPanel
          onChooseFile={page.chooseFile}
          onPasteText={page.pasteText}
          onClose={page.close}
        />
      </AppPage>
    );
  }
  if (page.status === 'limit') {
    return (
      <AppPage kicker={kicker} title={title} back={<BackToTools />}>
        <UsageLimitPanel
          paidTitle={t('limit.resumeTitle')}
          tier={page.tier}
          latest={
            page.latest
              ? { score: page.latest.score, suggestions: page.latest.suggestions.length }
              : null
          }
        />
      </AppPage>
    );
  }
  return (
    <AppPage kicker={kicker} title={title} back={<BackToTools />}>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <ResumeFormCard
          view={page.view}
          usage={page.usage}
          tier={page.tier}
          onSubmit={page.submit}
          className="lg:min-w-0 lg:flex-[1.4]"
        />
        <ResumePrivacyCard className="lg:min-w-0 lg:flex-1" />
      </div>
    </AppPage>
  );
}
