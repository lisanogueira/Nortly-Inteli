import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Callout } from '@/shared/ui/callout';
import { Card } from '@/shared/ui/card';
import { BlockHeader } from '../components/block-header';
import { QuestionCard } from '../components/question-card';
import { useBlockRunner } from '../hooks/use-block-runner';
import type { RunningAttempt } from '../interfaces/simulado.interface';

export function BlockRunner({ attempt }: { attempt: RunningAttempt }) {
  const { t } = useTranslation('simulado');
  const runner = useBlockRunner(attempt);
  const last = runner.number === runner.total;
  return (
    <div className="flex flex-col gap-4">
      <BlockHeader
        number={runner.number}
        total={runner.total}
        remainingMs={runner.remainingMs}
        answered={runner.answered}
        expected={runner.expected}
        discarded={runner.discardedId !== null}
      />
      {runner.questions.map((question, index) => (
        <QuestionCard
          key={question.id}
          index={index}
          question={question}
          choice={runner.choiceOf(question.id)}
          discarded={runner.discardedId === question.id}
          onChoose={(choice) => {
            runner.choose(question.id, choice);
          }}
          onToggleDiscard={() => {
            runner.toggleDiscard(question.id);
          }}
        />
      ))}
      {runner.confirming ? (
        <Card padding="md" tone="brasaTint">
          <p className="m-0 text-body font-bold">{t('runner.confirmTitle')}</p>
          {runner.discardedId === null ? (
            <Callout icon="warning" tone="erro">
              {t('runner.noDiscardWarning')}
            </Callout>
          ) : null}
          {runner.answered < runner.expected ? (
            <p className="m-0 text-sm">
              {t('runner.blankWarning', { count: runner.expected - runner.answered })}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <Button loading={runner.submitting} onClick={runner.submit}>
              {t(last ? 'runner.finish' : 'runner.confirm')}
            </Button>
            <Button variant="secondary" onClick={runner.cancelConfirm}>
              {t('runner.keepEditing')}
            </Button>
          </div>
        </Card>
      ) : (
        <Button className="self-start" onClick={runner.askConfirm}>
          {t(last ? 'runner.finish' : 'runner.next')}
        </Button>
      )}
    </div>
  );
}
