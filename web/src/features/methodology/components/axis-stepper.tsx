import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Icon } from '@/shared/ui/icon';
import type { Axis } from '../domain/methodology-data';

export interface AxisStepperProps {
  axes: Axis[];
  index: number;
  onSelect: (index: number) => void;
}

export function AxisStepper({ axes, index, onSelect }: AxisStepperProps) {
  const { t } = useTranslation('methodology');
  return (
    <div role="tablist" aria-label={t('stepper.label')} className="grid grid-cols-3 gap-2">
      {axes.map((axis, position) => {
        const active = position === index;
        const done = position < index;
        return (
          <button
            key={axis.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => {
              onSelect(position);
            }}
            className={cn(
              'flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-20 border-0 px-2 text-center transition-colors sm:justify-start sm:gap-3 sm:px-4 sm:text-left',
              active ? 'bg-ink text-surface' : 'bg-surface text-ink hover:bg-sunken',
            )}
          >
            <span
              className={cn(
                'hidden size-8 flex-none items-center justify-center rounded-full text-chip font-extrabold sm:flex',
                active && 'bg-surface text-ink',
                done && 'bg-teal text-ink',
                !active && !done && 'bg-sunken text-ink-2',
              )}
            >
              {done ? <Icon name="check" size={18} /> : position + 1}
            </span>
            <span className="flex min-w-0 flex-col">
              <span
                className={cn(
                  'hidden text-sm sm:inline',
                  active ? 'text-surface/70' : 'text-muted',
                )}
              >
                {t('stepper.step', { index: position + 1 })}
              </span>
              <span className="truncate text-lab font-extrabold">{t(`axes.${axis.id}.name`)}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
