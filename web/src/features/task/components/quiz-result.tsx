import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { IconTile } from '@/shared/ui/icon-tile';
import type { QuizResult } from '../interfaces/task.interface';

export interface QuizResultPanelProps {
  result: QuizResult;
  onRetry: () => void;
  onReread: () => void;
}

function PassedActions({ result }: { result: QuizResult }) {
  const { t } = useTranslation('task');
  const primary = result.trailCompleted ? 'trailDone' : result.nextTaskId ? 'nextTask' : 'back';
  const variantFor = (key: typeof primary) => (key === primary ? 'primary' : 'secondary');
  return (
    <div className="flex flex-wrap gap-3">
      {result.trailCompleted ? (
        <Link
          to="/trilha/concluida"
          className={buttonVariants({ variant: variantFor('trailDone') })}
        >
          {t('result.trailDone')}
        </Link>
      ) : null}
      {result.nextTaskId ? (
        <Link
          to="/tarefas/$taskId"
          params={{ taskId: result.nextTaskId }}
          className={buttonVariants({ variant: variantFor('nextTask') })}
        >
          {t('result.nextTask')}
        </Link>
      ) : null}
      <Link to="/" className={buttonVariants({ variant: variantFor('back') })}>
        {t('result.backToTrail')}
      </Link>
    </div>
  );
}

export function QuizResultPanel({ result, onRetry, onReread }: QuizResultPanelProps) {
  const { t } = useTranslation('task');
  if (!result.passed) {
    return (
      <Card tone="brasaTint" padding="lg" className="gap-4">
        <IconTile icon="refresh" tone="brasa" size="lg" iconSize={28} />
        <h1 className="text-t1 font-extrabold">{t('result.failedTitle')}</h1>
        <p className="text-lead text-ink-2">
          {t('result.failedBody', {
            correct: result.correctCount,
            total: result.total,
            passing: result.passingScore,
          })}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={onRetry}>{t('result.retry')}</Button>
          <Button variant="secondary" onClick={onReread}>
            {t('result.reread')}
          </Button>
        </div>
      </Card>
    );
  }
  const review = result.alreadyCompleted;
  return (
    <Card tone={review ? 'default' : 'tealTint'} padding="lg" className="gap-4">
      <IconTile icon="check" tone="teal" size="lg" iconSize={30} />
      <h1 className="text-t1 font-extrabold">
        {review ? t('result.reviewTitle') : t('result.passedTitle')}
      </h1>
      <p className="text-lead text-ink-2">
        {t(review ? 'result.reviewBody' : 'result.passedBody', {
          correct: result.correctCount,
          total: result.total,
        })}
      </p>
      {review ? null : (
        <div className="flex flex-wrap gap-2">
          <Chip tone="brasa" icon="bolt">
            {t('result.xp', { xp: result.xpEarned })}
          </Chip>
          {result.bonusXp > 0 ? (
            <Chip tone="brasa" icon="gift">
              {t('result.bonus', { xp: result.bonusXp })}
            </Chip>
          ) : null}
          <Chip tone="brasa" icon="flame">
            {result.streakCounted
              ? t('result.streak', { count: result.streakDays })
              : t('result.streakKept')}
          </Chip>
          {result.newLevel ? (
            <Chip tone="violet" icon="star">
              {t('result.level', { level: result.newLevel })}
            </Chip>
          ) : null}
        </div>
      )}
      <PassedActions result={result} />
    </Card>
  );
}
