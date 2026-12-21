import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatClock } from '@/shared/lib/format';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';

export interface BlockHeaderProps {
  number: number;
  total: number;
  remainingMs: number;
  answered: number;
  expected: number;
  discarded: boolean;
  children?: ReactNode;
}

export function BlockHeader(props: BlockHeaderProps) {
  const { t } = useTranslation('simulado');
  const lowTime = props.remainingMs < 10 * 60_000;
  return (
    <Card padding="sm" className="flex-row flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-body font-extrabold">
          {t('runner.block', { number: props.number, total: props.total })}
        </span>
        <Chip tone={lowTime ? 'erro' : 'neutral'} icon="timer">
          {formatClock(Math.ceil(props.remainingMs / 1000))}
        </Chip>
        <Chip tone={props.answered >= props.expected ? 'teal' : 'neutral'}>
          {t('runner.answered', { answered: props.answered, expected: props.expected })}
        </Chip>
        <Chip tone={props.discarded ? 'teal' : 'brasa'}>
          {t(props.discarded ? 'runner.discardDone' : 'runner.discardMissing')}
        </Chip>
      </div>
      {props.children}
    </Card>
  );
}
