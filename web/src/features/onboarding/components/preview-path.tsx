import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Icon } from '@/shared/ui/icon';
import type { OnboardingTaskPreview } from '../interfaces/onboarding.interface';

const visibleNodes = 4;
const placeholderIds = ['first', 'second', 'third'] as const;

function PathNode({ task, index }: { task: OnboardingTaskPreview; index: number }) {
  const { t } = useTranslation('onboarding');
  const current = index === 0;
  return (
    <li
      className="relative flex w-[112px] animate-sheet flex-col items-center gap-2 text-center"
      style={{ animationDelay: `${String(index * 90)}ms` }}
    >
      <span
        className={cn(
          'flex flex-none items-center justify-center',
          current
            ? 'size-[72px] rounded-26 bg-teal text-ink shadow-ledge-teal'
            : 'box-border size-[60px] rounded-22 border-[3px] border-dashed border-control bg-sunken text-muted',
        )}
      >
        <Icon
          name={current ? 'play' : 'lock'}
          size={current ? 30 : 24}
          className={current ? 'fill-current' : ''}
        />
      </span>
      <span className="line-clamp-2 text-xs leading-4 font-bold text-ink">{task.title}</span>
      <span className="font-mono text-xs text-muted">{t('preview.xp', { xp: task.xp })}</span>
    </li>
  );
}

export function PreviewPath({ tasks }: { tasks: OnboardingTaskPreview[] }) {
  const { t } = useTranslation('onboarding');
  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className="absolute top-[34px] right-8 left-8 h-1.5 rounded-full bg-line"
      />
      <ol
        aria-label={t('preview.pathLabel')}
        className="relative m-0 flex list-none items-start justify-between p-0"
      >
        {tasks.slice(0, visibleNodes).map((task, index) => (
          <PathNode key={task.id} task={task} index={index} />
        ))}
      </ol>
    </div>
  );
}

export function PreviewPathPlaceholder() {
  return (
    <div aria-hidden="true" className="relative">
      <span className="absolute top-[34px] right-10 left-10 h-1.5 rounded-full bg-line" />
      <div className="relative flex items-start justify-between px-2">
        {placeholderIds.map((id) => (
          <span
            key={id}
            className="box-border size-[64px] rounded-24 border-[3px] border-dashed border-control bg-sunken"
          />
        ))}
      </div>
    </div>
  );
}
