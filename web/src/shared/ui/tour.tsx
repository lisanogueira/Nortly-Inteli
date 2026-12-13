import { cn } from '@/shared/lib/cn';
import { Button } from './button';
import { Icon } from './icon';
import { computeLayout, holeFromRect, type TourPlacement } from './tour-geometry';
import { useTourKeys, useTourPlacement } from './use-tour-placement';

export interface TourStep {
  target: string;
  title: string;
  body: string;
  placement?: TourPlacement;
}

export interface TourLabels {
  next: string;
  back: string;
  finish: string;
  skip: string;
  count: (current: number, total: number) => string;
}

export interface TourProps {
  open: boolean;
  steps: TourStep[];
  step: number;
  labels: TourLabels;
  onStepChange: (step: number) => void;
  onClose: () => void;
  onFinish: () => void;
}

const popWidth = 340;
const holePadding = 8;

export function Tour({ open, steps, step, labels, onStepChange, onClose, onFinish }: TourProps) {
  const current = steps[step];
  const last = step === steps.length - 1;
  const next = () => {
    if (last) onFinish();
    else onStepChange(step + 1);
  };
  const back = () => {
    if (step > 0) onStepChange(step - 1);
  };
  const { rect, viewport } = useTourPlacement(open, current?.target, step);
  useTourKeys(open, { onClose, onNext: next, onBack: back });
  if (!open || !current) return null;

  const hole = rect ? holeFromRect(rect, holePadding) : null;
  const { pos } = computeLayout(hole, viewport, popWidth, current.placement ?? 'auto');

  return (
    <div className="fixed inset-0 z-60" role="dialog" aria-modal="true" aria-label={current.title}>
      <div className="absolute inset-0" />
      {hole ? (
        <div
          className="pointer-events-none absolute animate-fade rounded-24 transition-[top,left,width,height] duration-200 ease-out"
          style={{
            ...hole,
            boxShadow: '0 0 0 3px var(--color-teal), 0 0 0 9999px var(--color-scrim)',
          }}
        />
      ) : (
        <div className="absolute inset-0 animate-fade bg-scrim" />
      )}
      <div
        key={step}
        className="absolute box-border flex animate-sheet flex-col gap-2 rounded-24 bg-surface p-5 text-ink shadow-sheet"
        style={{ width: popWidth, ...pos }}
      >
        <div className="-mt-1 -mr-2 flex items-center justify-between">
          <span className="font-mono text-xs text-muted">
            {labels.count(step + 1, steps.length)}
          </span>
          <button
            type="button"
            aria-label={labels.skip}
            onClick={onClose}
            className="flex size-9 cursor-pointer items-center justify-center rounded-12 border-0 bg-transparent text-muted hover:bg-sunken"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        <h2 className="text-t4 font-extrabold">{current.title}</h2>
        <p className="text-sm text-ink-2">{current.body}</p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex gap-1">
            {steps.map((item, index) => (
              <span
                key={item.target}
                className={cn(
                  'h-1.5 rounded-full transition-[width,background-color] duration-200',
                  index === step ? 'w-4 bg-teal' : 'w-1.5 bg-line',
                )}
              />
            ))}
          </div>
          <div className="flex gap-1.5">
            {step > 0 ? (
              <Button size="sm" variant="ghost" onClick={back}>
                {labels.back}
              </Button>
            ) : null}
            <Button size="sm" onClick={next}>
              {last ? labels.finish : labels.next}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
