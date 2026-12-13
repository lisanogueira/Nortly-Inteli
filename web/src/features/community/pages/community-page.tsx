import { AppPage } from '@/features/shell';
import { CommunityTabs } from '../components/community-tabs';
import { useCommunityPage } from '../hooks/use-community-page';
import type { CommunityTab } from '../interfaces/community-tab.interface';
import { ConversationsTab } from './conversations-tab';
import { MentorsTab } from './mentors-tab';
import { RoomsTab } from './rooms-tab';

export interface CommunityPageProps {
  tab: CommunityTab;
}

export function CommunityPage({ tab }: CommunityPageProps) {
  const page = useCommunityPage(tab);
  return (
    <AppPage kicker={page.kicker} title={page.title}>
      <div data-tour="community-tabs" className="self-start">
        <CommunityTabs tab={tab} onChange={page.changeTab} />
      </div>
      <div data-tour="community-content" className="flex flex-col gap-6">
        {tab === 'conversas' ? <ConversationsTab /> : null}
        {tab === 'salas' ? <RoomsTab /> : null}
        {tab === 'mentores' ? <MentorsTab /> : null}
      </div>
    </AppPage>
  );
}
