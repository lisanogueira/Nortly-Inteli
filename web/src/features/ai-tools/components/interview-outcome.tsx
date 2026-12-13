import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { IconTile } from '@/shared/ui/icon-tile';
import type { InterviewResult } from '../interfaces/ai-tools.interface';
import { ScoreBlock } from './score-block';
import { SuggestionList } from './suggestion-card';

export interface InterviewResultPanelProps {
  result: InterviewResult;
  onConclude: () => void;
}

export function InterviewResultPanel({ result, onConclude }: InterviewResultPanelProps) {
  const { t } = useTranslation('aiTools');
  return (
    <div className="flex max-w-[1100px] flex-col gap-6 lg:flex-row lg:items-start">
      <ScoreBlock
        tone="azul"
        kicker={t('interview.result.kicker')}
        score={result.score}
        caption={t('scoreCaption')}
        className="lg:w-[340px]"
      />
      <Card className="min-w-0 flex-1 gap-3.5">
        <h2 className="text-t2 font-extrabold">{t('interview.result.suggestions')}</h2>
        <SuggestionList
          suggestions={result.suggestions}
          tone="sunken"
          className="flex flex-col gap-3.5"
        />
        <div>
          <Button onClick={onConclude}>{t('interview.result.conclude')}</Button>
        </div>
      </Card>
    </div>
  );
}

export interface InterviewDiscardedProps {
  result: InterviewResult;
}

export function InterviewDiscarded({ result }: InterviewDiscardedProps) {
  const { t } = useTranslation('aiTools');
  return (
    <Card role="status" className="max-w-[860px] gap-4">
      <IconTile
        icon="shield"
        tone="azulTint"
        size="lg"
        iconSize={32}
        className="size-18 rounded-26"
      />
      <h2 className="text-t2 font-extrabold">{t('interview.discarded.title')}</h2>
      <p className="text-lead text-ink-2">{t('interview.discarded.body')}</p>
      <div className="flex min-h-16 items-center gap-3.5 rounded-16 bg-sunken px-[18px]">
        <span className="flex-1 text-lab font-bold">{t('interview.discarded.today')}</span>
        <span className="text-sm text-muted">
          {t('interview.discarded.detail', {
            score: result.score,
            count: result.suggestions.length,
          })}
        </span>
        <Chip tone="teal">{t('interview.discarded.saved')}</Chip>
      </div>
      <Link to="/ia" className={buttonVariants({ className: 'self-start' })}>
        {t('interview.discarded.back')}
      </Link>
    </Card>
  );
}

export interface InterviewFailureProps {
  onRetry: () => void;
  onExit: () => void;
}

export function InterviewFailure({ onRetry, onExit }: InterviewFailureProps) {
  const { t } = useTranslation('aiTools');
  return (
    <Card role="alert" className="max-w-[860px] gap-4">
      <Chip tone="erro" className="self-start">
        {t('interview.failure.badge')}
      </Chip>
      <h2 className="text-t2 font-extrabold">{t('interview.failure.title')}</h2>
      <p className="text-lead text-ink-2">{t('interview.failure.body')}</p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={onRetry}>{t('interview.failure.retry')}</Button>
        <Button variant="secondary" onClick={onExit}>
          {t('interview.failure.exit')}
        </Button>
      </div>
    </Card>
  );
}
