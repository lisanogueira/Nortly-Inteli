import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { StatePanel } from '@/shared/ui/state-panel';
import { HubSkeleton } from '../components/hub-skeleton';
import { PrivacyBlock } from '../components/privacy-block';
import { ToolCard } from '../components/tool-card';
import { UsageChip } from '../components/usage-chip';
import { useAiUsage } from '../hooks/use-ai-usage';
import { interviewMaxMinutes, interviewQuestionCount } from '../hooks/use-interview-page';

export function AiHubPage() {
  const { t } = useTranslation('aiTools');
  const state = useAiUsage();
  const kicker = t('kicker');
  const title = t('title');
  const lead = t('hub.lead');

  if (state.status === 'loading') {
    return (
      <AppPage kicker={kicker} title={title} lead={lead}>
        <HubSkeleton />
      </AppPage>
    );
  }
  if (state.status === 'error') {
    return (
      <AppPage kicker={kicker} title={title} lead={lead}>
        <StatePanel
          icon="offline"
          tone="erroTint"
          title={t('error.title')}
          description={t('error.body')}
          actionLabel={t('error.retry')}
          onAction={state.retry}
        />
      </AppPage>
    );
  }
  const { usage } = state;
  return (
    <AppPage kicker={kicker} title={title} lead={lead}>
      <div data-tour="ai-tools" className="grid gap-6 md:grid-cols-2">
        <ToolCard
          to="/ia/curriculo"
          icon="document"
          title={t('hub.resumeTitle')}
          description={t('hub.resumeBody')}
          items={[t('hub.resumeScore'), t('hub.resumePriorities'), t('hub.resumeFormats')]}
          actionLabel={t('hub.resumeAction')}
          usage={<UsageChip usage={usage.resume} tier={usage.tier} className="self-start" />}
        />
        <ToolCard
          icon="microphone"
          title={t('hub.interviewTitle')}
          description={t('hub.interviewBody')}
          items={[
            t('hub.interviewQuestions', {
              count: interviewQuestionCount,
              minutes: interviewMaxMinutes,
            }),
            t('hub.interviewResult'),
            t('hub.interviewMicrophone'),
          ]}
          actionLabel={t('hub.interviewAction')}
          comingSoon
        />
      </div>
      <div data-tour="ai-privacy">
        <PrivacyBlock />
      </div>
    </AppPage>
  );
}
