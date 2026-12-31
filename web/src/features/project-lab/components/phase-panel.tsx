import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatClock } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Callout } from '@/shared/ui/callout';
import { Card } from '@/shared/ui/card';
import { phases } from '../domain/phases';

export interface PhasePanelProps {
  phaseIndex: number;
  remainingSeconds: number;
  running: boolean;
  started: boolean;
  onToggle: () => void;
  onNext: () => void;
  solo: boolean;
}

export function PhasePanel(props: PhasePanelProps) {
  const { t } = useTranslation('projectLab');
  const phase = phases[props.phaseIndex] ?? phases[0];
  const last = props.phaseIndex === phases.length - 1;
  const timeUp = props.started && props.remainingSeconds === 0;
  let toggleKey: 'phases.start' | 'phases.pause' | 'phases.resume' = 'phases.start';
  if (props.running) toggleKey = 'phases.pause';
  else if (props.started) toggleKey = 'phases.resume';
  return (
    <Card padding="lg">
      <h2 className="m-0 text-t3 font-extrabold">{t('phases.title')}</h2>
      <ol className="m-0 flex list-none flex-wrap gap-2 p-0">
        {phases.map((item, index) => (
          <li
            key={item.key}
            className={cn(
              'rounded-full px-3 py-1 text-sm font-bold',
              index === props.phaseIndex ? 'bg-teal text-ink' : 'bg-sunken text-ink-2',
            )}
          >
            {`${t(`phases.items.${item.key}.name`)} · ${t('phases.minutes', { minutes: item.minutes })}`}
          </li>
        ))}
      </ol>
      <span className="text-lab font-bold text-ink-2">
        {t('phases.step', { number: props.phaseIndex + 1, total: phases.length })}
      </span>
      <h3 className="m-0 text-t4 font-extrabold">{t(`phases.items.${phase.key}.name`)}</h3>
      <p className="m-0 text-body">{t(`phases.items.${phase.key}.body`)}</p>
      {props.solo ? (
        <Callout icon="info" tone="neutral">
          {t('phases.soloTip')}
        </Callout>
      ) : null}
      <Callout icon="eye" tone="violet">
        {t(`phases.items.${phase.key}.watch`)}
      </Callout>
      <div className="flex flex-wrap items-center gap-3">
        <span
          aria-live="polite"
          className={cn('text-t2 font-extrabold tabular-nums', timeUp && 'text-brasa')}
        >
          {formatClock(props.remainingSeconds)}
        </span>
        <Button variant="secondary" onClick={props.onToggle} disabled={timeUp}>
          {t(toggleKey)}
        </Button>
        <Button onClick={props.onNext}>{t(last ? 'phases.finish' : 'phases.next')}</Button>
      </div>
      {timeUp ? (
        <Callout icon="timer" tone="brasa">
          {t('phases.timeUp')}
        </Callout>
      ) : null}
    </Card>
  );
}
