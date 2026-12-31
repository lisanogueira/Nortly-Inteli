import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { AboutCard } from '../components/about-card';
import { AccountLinksCard } from '../components/account-links-card';
import { CandidacyLinksCard } from '../components/candidacy-links-card';
import { ConnectionsCard } from '../components/connections-card';
import { LevelBlock } from '../components/level-block';
import { PhoneSettingsCard } from '../components/phone-settings-card';
import { ProfileError } from '../components/profile-error';
import { ProfileIdentityCard } from '../components/profile-identity-card';
import { ProfileSkeleton } from '../components/profile-skeleton';
import { useProfilePage } from '../hooks/use-profile-page';
import { useProfileView } from '../hooks/use-profile-view';
import type { ProfileOverview, StickerShelf } from '../interfaces/profile.interface';

interface ProfileViewProps {
  profile: ProfileOverview;
  stickers: StickerShelf | null;
}

function visibleItems(profile: ProfileOverview): number {
  return Object.values(profile.privacy).filter(Boolean).length;
}

function ProfileView({ profile, stickers }: ProfileViewProps) {
  const { about, connections, avatar } = useProfileView(profile);
  return (
    <div data-ink-cards="" className="flex flex-col gap-4 md:gap-6">
      <div className="grid gap-4 *:min-w-0 md:gap-5 lg:grid-cols-3">
        <div data-tour="profile-photo" className="lg:col-span-2">
          <ProfileIdentityCard
            name={profile.name}
            avatarUrl={profile.avatarUrl}
            avatar={avatar}
            careerName={profile.preview.careerName}
            visibleCount={visibleItems(profile)}
            stickers={stickers}
          />
        </div>
        <LevelBlock preview={profile.preview} stickerCount={stickers?.unlocked.length ?? 0} />
      </div>
      <div
        data-tour="profile-about"
        className="grid items-start gap-4 *:min-w-0 md:gap-5 lg:grid-cols-2"
      >
        <AboutCard
          about={about}
          situationId={profile.situation}
          jobTitle={profile.jobTitle}
          targetCourse={profile.targetCourse}
        />
        <ConnectionsCard connections={profile.connections} controller={connections} />
      </div>
      <div className="hidden md:block">
        <CandidacyLinksCard />
      </div>
      <div data-tour="profile-settings">
        <AccountLinksCard maxNotificationsPerDay={profile.maxNotificationsPerDay} />
      </div>
      <PhoneSettingsCard />
    </div>
  );
}

export function ProfilePage() {
  const { t } = useTranslation('profile');
  const page = useProfilePage();
  return (
    <AppPage kicker={t('kicker')} title={t('title')}>
      {page.status === 'loading' ? <ProfileSkeleton /> : null}
      {page.status === 'error' ? <ProfileError onRetry={page.retry} /> : null}
      {page.status === 'success' ? (
        <ProfileView profile={page.profile} stickers={page.stickers} />
      ) : null}
    </AppPage>
  );
}
