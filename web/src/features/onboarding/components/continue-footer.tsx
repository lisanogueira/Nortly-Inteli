import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';

export interface ContinueFooterProps {
  label: string;
  ready?: boolean;
  loading?: boolean | undefined;
  hint?: string | undefined;
  backLabel?: string | undefined;
  onBack?: (() => void) | undefined;
  onContinue: () => void;
  children?: ReactNode;
  secondary?: ReactNode;
}

export function ContinueFooter({
  label,
  ready = true,
  loading = false,
  hint,
  backLabel,
  onBack,
  onContinue,
  children,
  secondary,
}: ContinueFooterProps) {
  const { t } = useTranslation('onboarding');
  const shownHint = ready ? undefined : (hint ?? t('disabledHint'));
  return (
    <div className="sticky bottom-0 mt-2 flex flex-col gap-2 bg-bg pt-4 pb-2">
      {shownHint ? (
        <span role="status" className="text-sm text-ink-2">
          {shownHint}
        </span>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {onBack ? (
            <Button variant="ghost" onClick={onBack}>
              <Icon name="back" size={18} />
              {backLabel ?? t('back')}
            </Button>
          ) : null}
          {secondary}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3">
          {children}
          <Button
            className={ready ? 'min-w-[200px]' : 'min-w-[200px] text-ink-2'}
            variant={ready ? 'primary' : 'disabled'}
            disabled={!ready || loading}
            loading={loading}
            onClick={onContinue}
          >
            {label}
          </Button>
        </div>
      </div>
    </div>
  );
}
