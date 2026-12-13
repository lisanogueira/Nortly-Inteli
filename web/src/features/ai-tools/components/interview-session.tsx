import { useTranslation } from 'react-i18next';
import { formatClock } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { ProgressBar } from '@/shared/ui/progress-bar';
import type { InterviewQuestion } from '../interfaces/ai-tools.interface';
import { MicLevelMeter } from './mic-level-meter';

export interface InterviewSessionProps {
  question: InterviewQuestion;
  index: number;
  total: number;
  remainingSeconds: number;
  level: number;
  onSend: () => void;
  onRepeat: () => void;
}

export function InterviewSession({
  question,
  index,
  total,
  remainingSeconds,
  level,
  onSend,
  onRepeat,
}: InterviewSessionProps) {
  const { t } = useTranslation('aiTools');
  const counter = t('interview.session.counter', { index: index + 1, total });
  return (
    <Card className="max-w-[860px] gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-kick font-semibold text-muted">
          {counter} · {t('interview.session.listening')}
        </span>
        <Chip tone="azul" icon="timer">
          {t('interview.session.autoSend', { time: formatClock(remainingSeconds) })}
        </Chip>
      </div>
      <ProgressBar
        value={(index / total) * 100}
        label={t('interview.session.progress')}
        tone="azul"
      />
      <h2 aria-live="polite" className="text-t2 font-extrabold">
        {question.prompt}
      </h2>
      <MicLevelMeter level={level} label={t('interview.session.level')} />
      <p className="text-sm text-muted">{t('interview.session.hint')}</p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={onSend}>{t('interview.session.send')}</Button>
        <Button variant="ghost" onClick={onRepeat}>
          {t('interview.session.repeat')}
        </Button>
      </div>
    </Card>
  );
}
