import { useTranslation } from 'react-i18next';
import { Avatar } from '@/shared/ui/avatar';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';
import type { IconName } from '@/shared/ui/icon-registry';
import { LogoMark } from '@/shared/ui/logo';
import type { TiltOffset } from '../hooks/use-pointer-tilt';
import type { PreviewModel } from '../interfaces/onboarding-view.interface';
import { PreviewPath, PreviewPathPlaceholder } from './preview-path';

const navIcons: IconName[] = ['trail', 'trophy', 'chat', 'user'];
const maxTiltDegrees = 5;
const midParallax = 6;
const nearParallax = 12;

export interface OnboardingPreviewProps {
  model: PreviewModel;
  tilt: TiltOffset;
}

function shift(tilt: TiltOffset, amount: number) {
  return { transform: `translate(${String(tilt.x * amount)}px, ${String(tilt.y * amount)}px)` };
}

function Sidebar({ model, tilt }: OnboardingPreviewProps) {
  return (
    <div className="flex w-[76px] flex-none flex-col items-center gap-3 bg-surface px-3 py-5">
      <LogoMark height={30} />
      <div className="mt-3 flex flex-col gap-2" style={shift(tilt, midParallax)}>
        {navIcons.map((name, index) => (
          <span
            key={name}
            className={
              index === 0
                ? 'flex size-11 items-center justify-center rounded-18 bg-teal text-ink'
                : 'flex size-11 items-center justify-center rounded-18 text-ink-2'
            }
          >
            <Icon name={name} size={22} />
          </span>
        ))}
      </div>
      <span className="mt-auto" style={shift(tilt, nearParallax)}>
        {model.nickname ? (
          <Avatar name={model.nickname} />
        ) : (
          <span className="block size-10 rounded-full bg-sunken" />
        )}
      </span>
    </div>
  );
}

function Header({ model }: { model: PreviewModel }) {
  const { t } = useTranslation('onboarding');
  if (!model.nickname) {
    return <span aria-hidden="true" className="block h-8 w-56 rounded-12 bg-sunken" />;
  }
  return (
    <h3 key="greeting" className="animate-sheet font-display text-t3 font-extrabold">
      {t(`preview.greeting.${model.greeting}`, { name: model.nickname })}
    </h3>
  );
}

function Chips({ model }: { model: PreviewModel }) {
  const { t } = useTranslation('onboarding');
  if (!model.nickname) return null;
  return (
    <div className="flex animate-fade flex-wrap gap-2">
      <Chip tone="brasa" icon="flame">
        {t('preview.streak', { count: 0 })}
      </Chip>
      <Chip tone="teal" icon="bolt">
        {t('preview.xpTotal', { xp: 0 })}
      </Chip>
      {model.level ? <Chip tone="violet">{t(`preview.level.${model.level}`)}</Chip> : null}
      {model.startingPoint ? <Chip>{t(`preview.start.${model.startingPoint}`)}</Chip> : null}
      {model.goal ? <Chip tone="azul">{t(`preview.goal.${model.goal}`)}</Chip> : null}
    </div>
  );
}

function StageBlock({ model, tilt }: OnboardingPreviewProps) {
  const { t } = useTranslation('onboarding');
  const { career } = model;
  const stage = career?.stages[0];
  if (!career || !stage) {
    return (
      <div className="flex min-h-[116px] flex-col justify-center gap-1 rounded-28 bg-sunken px-6 py-5">
        <span className="font-display text-t4 font-extrabold text-ink-2">
          {t('preview.stageEmptyTitle')}
        </span>
        <span className="text-sm text-muted">{t('preview.stageEmptyBody')}</span>
      </div>
    );
  }
  return (
    <div
      key={career.id}
      className="relative flex min-h-[116px] animate-sheet flex-col justify-center gap-1 overflow-hidden rounded-28 bg-teal px-6 py-5 text-ink"
    >
      <svg
        viewBox="0 0 120 120"
        aria-hidden="true"
        className="absolute top-0 right-4 h-[116px] w-[120px]"
        style={shift(tilt, nearParallax)}
      >
        <circle cx="78" cy="42" r="26" className="fill-violet" />
        <rect x="34" y="58" width="36" height="36" rx="12" className="fill-surface opacity-70" />
        <path d="M70 120a24 24 0 0 1 48 0z" className="fill-brasa" />
      </svg>
      <span className="relative text-kick font-bold">
        {t('preview.stageKicker', { career: career.name, total: career.totalStages })}
      </span>
      <span className="relative font-display text-t3 font-extrabold">{stage.title}</span>
      <span className="relative text-sm">
        {t('preview.stageTasks', { count: stage.tasks.length })}
      </span>
    </div>
  );
}

function Reminder({ time }: { time: string }) {
  const { t } = useTranslation('onboarding');
  return (
    <div className="flex animate-sheet items-center gap-3 rounded-22 bg-surface p-4">
      <span className="flex size-11 flex-none items-center justify-center rounded-16 bg-teal-tint text-teal-deep">
        <Icon name="bell" size={22} />
      </span>
      <span className="flex flex-col">
        <span className="text-lab font-bold">{t('preview.reminder', { time })}</span>
        <span className="text-sm text-muted">{t('preview.reminderBody')}</span>
      </span>
    </div>
  );
}

function LockOverlay() {
  const { t } = useTranslation('onboarding');
  return (
    <div className="absolute inset-0 flex animate-fade flex-col items-center justify-center gap-3 bg-bg/75 text-center backdrop-blur-[3px]">
      <span className="flex size-16 items-center justify-center rounded-24 bg-ink text-surface">
        <Icon name="lock" size={30} />
      </span>
      <span className="font-display text-t3 font-extrabold">{t('preview.lockTitle')}</span>
      <span className="max-w-[260px] text-sm text-ink-2">{t('preview.lockBody')}</span>
    </div>
  );
}

export function OnboardingPreview({ model, tilt }: OnboardingPreviewProps) {
  const { t } = useTranslation('onboarding');
  const style = {
    transform: `perspective(1200px) rotateX(${String(-tilt.y * maxTiltDegrees)}deg) rotateY(${String(tilt.x * maxTiltDegrees)}deg)`,
    transition: 'transform 180ms ease-out',
  };
  return (
    <div
      role="img"
      aria-label={t('preview.label')}
      style={style}
      className="relative flex min-h-[500px] w-full max-w-[640px] overflow-hidden rounded-36 bg-bg shadow-sheet"
    >
      <Sidebar model={model} tilt={tilt} />
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-6">
        <Header model={model} />
        <Chips model={model} />
        <StageBlock model={model} tilt={tilt} />
        <div className="rounded-28 bg-surface p-5" style={shift(tilt, midParallax)}>
          {model.career?.stages[0] ? (
            <PreviewPath tasks={model.career.stages[0].tasks} />
          ) : (
            <PreviewPathPlaceholder />
          )}
        </div>
        {model.reminderTime ? <Reminder time={model.reminderTime} /> : null}
      </div>
      {model.locked ? <LockOverlay /> : null}
    </div>
  );
}
