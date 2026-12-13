import type { PointerEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Logo } from '@/shared/ui/logo';

export interface OnboardingFrameProps {
  stepIndex: number;
  stepTotal: number;
  stepKey: string;
  caption: string;
  preview: ReactNode;
  onPreviewMove?: ((event: PointerEvent<HTMLElement>) => void) | undefined;
  onPreviewLeave?: (() => void) | undefined;
  children: ReactNode;
}

export function OnboardingFrame({
  stepIndex,
  stepTotal,
  stepKey,
  caption,
  preview,
  onPreviewMove,
  onPreviewLeave,
  children,
}: OnboardingFrameProps) {
  const { t } = useTranslation('onboarding');
  const bars = Array.from({ length: stepTotal }, (_, index) => `step-${String(index)}`);
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-bg px-14 pt-7 max-[1040px]:px-6 max-[1040px]:pt-5">
      <div className="mx-auto flex w-full max-w-[1320px] items-center justify-between">
        <Logo />
        <span className="font-mono text-mono text-muted tabular-nums">
          {t('progress.question', { index: stepIndex + 1, total: stepTotal })}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={t('progress.label')}
        aria-valuemin={1}
        aria-valuemax={stepTotal}
        aria-valuenow={stepIndex + 1}
        className="mx-auto mt-5 grid w-full max-w-[1320px] gap-1.5"
        style={{ gridTemplateColumns: `repeat(${String(stepTotal)}, 1fr)` }}
      >
        {bars.map((id, index) => (
          <span
            key={id}
            className={cn(
              'h-2 rounded-full transition-colors duration-300',
              index <= stepIndex ? 'bg-teal' : 'bg-sunken',
            )}
          />
        ))}
      </div>
      <div className="mx-auto grid min-h-0 w-full max-w-[1320px] flex-1 grid-cols-2 gap-14 max-[1040px]:grid-cols-1">
        <div
          key={stepKey}
          className="flex min-h-0 [scrollbar-width:thin] flex-col overflow-y-auto pr-1"
        >
          <div className="mx-auto my-auto flex w-full max-w-[640px] animate-sheet flex-col gap-5 py-8">
            {children}
          </div>
        </div>
        <div
          className="hidden min-h-0 flex-col items-center justify-center gap-6 min-[1040px]:flex"
          onPointerMove={onPreviewMove}
          onPointerLeave={onPreviewLeave}
        >
          {preview}
          {caption ? (
            <p key={caption} className="animate-fade text-center text-body text-ink-2">
              {caption}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
