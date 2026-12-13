import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import type { OAuthProvider } from '../interfaces/user.interface';

export interface OAuthLabels {
  google: string;
  github: string;
  email: string;
}

export interface OAuthButtonsProps {
  labels: OAuthLabels;
  pendingProvider: OAuthProvider | null;
  onContinue: (provider: OAuthProvider) => void;
  onEmail: () => void;
}

export function OAuthButtons({ labels, pendingProvider, onContinue, onEmail }: OAuthButtonsProps) {
  const busy = pendingProvider !== null;
  return (
    <>
      <Button
        variant="primary"
        block
        loading={pendingProvider === 'google'}
        disabled={busy}
        onClick={() => {
          onContinue('google');
        }}
      >
        {pendingProvider === 'google' ? null : (
          <span className="flex size-7 items-center justify-center rounded-full bg-surface">
            <Icon name="google" size={18} />
          </span>
        )}
        {labels.google}
      </Button>
      <Button
        variant="secondary"
        block
        loading={pendingProvider === 'github'}
        disabled={busy}
        onClick={() => {
          onContinue('github');
        }}
      >
        {pendingProvider === 'github' ? null : <Icon name="github" size={22} />}
        {labels.github}
      </Button>
      <Button variant="secondary" block disabled={busy} onClick={onEmail}>
        <Icon name="document" size={22} />
        {labels.email}
      </Button>
    </>
  );
}
