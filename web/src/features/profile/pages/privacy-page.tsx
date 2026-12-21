import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import { AccountCard } from '../components/account-card';
import { BlockedPeopleCard } from '../components/blocked-people-card';
import { DeleteAccountBanner } from '../components/delete-account-banner';
import { DeleteAccountDialog } from '../components/delete-account-dialog';
import { PrivacyProfileCard } from '../components/privacy-profile-card';
import { ProfileError } from '../components/profile-error';
import { ProfileSkeleton } from '../components/profile-skeleton';
import { SavedDataCard } from '../components/saved-data-card';
import { usePasswordAge } from '../hooks/use-password-age';
import { usePrivacyPage, type PrivacyPageState } from '../hooks/use-privacy-page';
import { usePrivacyView } from '../hooks/use-privacy-view';

type PrivacyReady = Extract<PrivacyPageState, { status: 'success' }>;

function PrivacyView({ page }: { page: PrivacyReady }) {
  const { account } = page;
  const { toggle, actions, deletion, session } = usePrivacyView(account.email);
  const passwordAge = usePasswordAge();
  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <div className="flex min-w-0 flex-1 flex-col gap-5">
        <PrivacyProfileCard
          privacy={page.privacy}
          preview={page.preview}
          hasLinkedin={page.hasLinkedin}
          onToggle={toggle}
        />
        <DeleteAccountBanner onStart={deletion.start} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-5">
        <SavedDataCard
          saved={account.savedResults}
          pendingKind={actions.pendingClearKind}
          onClear={actions.clearSaved}
        />
        <AccountCard
          account={account}
          passwordAge={passwordAge(account.passwordChangedAt)}
          sendingReset={actions.sendingReset}
          loggingOut={session.loggingOut}
          onChangePassword={actions.resetPassword}
          onLogout={session.logout}
        />
        <BlockedPeopleCard
          people={account.blocked}
          pendingId={actions.pendingUnblockId}
          onUnblock={actions.unblock}
        />
      </div>
      <DeleteAccountDialog
        open={deletion.open}
        form={deletion.form}
        confirmed={deletion.confirmed}
        deleting={deletion.deleting}
        onSubmit={deletion.submit}
        onClose={deletion.close}
      />
    </div>
  );
}

export function PrivacyPage() {
  const { t } = useTranslation('profile');
  const page = usePrivacyPage();
  return (
    <AppPage
      kicker={t('privacy.kicker')}
      title={t('privacy.title')}
      back={
        <Link to="/perfil" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
          <Icon name="back" size={20} />
          {t('backToProfile')}
        </Link>
      }
    >
      {page.status === 'loading' ? <ProfileSkeleton /> : null}
      {page.status === 'error' ? <ProfileError onRetry={page.retry} /> : null}
      {page.status === 'success' ? <PrivacyView page={page} /> : null}
    </AppPage>
  );
}
