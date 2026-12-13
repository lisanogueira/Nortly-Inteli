import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useShellSummary } from '@/features/shell';
import type { CommunityTab } from '../interfaces/community-tab.interface';

export interface CommunityPageView {
  kicker: string;
  title: string;
  changeTab: (tab: CommunityTab) => void;
}

export function useCommunityKickers(): { tabKicker: string; threadKicker: string } {
  const { t } = useTranslation('community');
  const summary = useShellSummary();
  const careerName = summary.status === 'success' ? summary.summary.career.name : null;
  return {
    tabKicker: careerName ?? t('kicker'),
    threadKicker: careerName ? t('threadKicker', { career: careerName }) : t('kicker'),
  };
}

export function useCommunityPage(tab: CommunityTab): CommunityPageView {
  const { t } = useTranslation('community');
  const navigate = useNavigate();
  const { tabKicker } = useCommunityKickers();
  return {
    kicker: tabKicker,
    title: t(`titles.${tab}`),
    changeTab: (next) => {
      void navigate({
        to: '/comunidade',
        search: next === 'conversas' ? {} : { aba: next },
        replace: true,
      });
    },
  };
}
