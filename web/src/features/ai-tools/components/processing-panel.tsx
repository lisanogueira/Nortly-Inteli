import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui/card';
import { ProgressBar } from '@/shared/ui/progress-bar';

export interface ProcessingPanelProps {
  title: string;
  description: string;
  progress: number;
  progressLabel: string;
  className?: string;
}

export function ProcessingPanel({
  title,
  description,
  progress,
  progressLabel,
  className,
}: ProcessingPanelProps) {
  return (
    <Card role="status" aria-live="polite" className={cn('gap-4', className)}>
      <h2 className="text-t2 font-extrabold">{title}</h2>
      <p className="text-lead text-ink-2">{description}</p>
      <ProgressBar value={progress} label={progressLabel} tone="azul" />
    </Card>
  );
}
