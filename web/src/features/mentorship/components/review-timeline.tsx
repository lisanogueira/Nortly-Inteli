import { cn } from '@/shared/lib/cn';
import type { TimelineState, TimelineStep } from '../interfaces/mentorship.interface';

const dotClass: Record<TimelineState, string> = {
  done: 'border-teal bg-teal',
  current: 'border-ink bg-brasa',
  todo: 'border-sunken bg-sunken',
};

export interface ReviewTimelineProps {
  steps: TimelineStep[];
}

export function ReviewTimeline({ steps }: ReviewTimelineProps) {
  return (
    <ol className="m-0 flex list-none flex-col p-0">
      {steps.map((step, index) => (
        <li key={step.title} className="flex items-start gap-4">
          <div className="flex flex-col items-center self-stretch">
            <span
              aria-hidden="true"
              className={cn(
                'box-border size-7 rounded-14 border-[3px] border-solid',
                dotClass[step.state],
              )}
            />
            {index < steps.length - 1 ? (
              <span aria-hidden="true" className="min-h-[30px] w-[3px] flex-1 bg-line" />
            ) : null}
          </div>
          <div className="pb-[18px]">
            <div className="text-lab font-bold">{step.title}</div>
            <div className="text-sm text-muted">{step.detail}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}
