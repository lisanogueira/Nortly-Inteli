import { useTranslation } from 'react-i18next';
import { Segmented } from '@/shared/ui/segmented';
import type { CommunityTab } from '../interfaces/community-tab.interface';

const tabs: CommunityTab[] = ['conversas', 'salas', 'mentores'];

export interface CommunityTabsProps {
  tab: CommunityTab;
  onChange: (tab: CommunityTab) => void;
}

export function CommunityTabs({ tab, onChange }: CommunityTabsProps) {
  const { t } = useTranslation('community');
  return (
    <Segmented
      label={t('tabs.label')}
      value={tab}
      onChange={onChange}
      options={tabs.map((value) => ({ value, label: t(`tabs.${value}`) }))}
    />
  );
}
