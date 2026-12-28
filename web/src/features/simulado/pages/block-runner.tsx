import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Callout } from '@/shared/ui/callout';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';
import { BlockHeader } from '../components/block-header';
import { QuestionCard } from '../components/question-card';
import { QuestionNavigator } from '../components/question-navigator';
import { useBlockRunner, type BlockRunner as Runner } from '../hooks/use-block-runner';
import type { RunningAttempt } from '../interfaces/simulado.interface';

function ConfirmCard({ runner, last }: { runner: Runner; last: boolean }) {
  const { t } = useTranslation('simulado');
  return (
    <Card id="simulado-confirm" padding="md" tone="brasaTint">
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
        <Button loading={runner.submitting} onClick={runner.submit} className="w-full sm:w-auto">
          {t(last ? 'runner.finish' : 'runner.confirm')}
        </Button>
        <Button variant="secondary" onClick={runner.cancelConfirm} className="w-full sm:w-auto">
          {t('runner.keepEditing')}
        </Button>
      </div>
    </Card>
  );
}

export function BlockRunner({ attempt }: { attempt: RunningAttempt }) {
  const { t } = useTranslation('simulado');
  const runner = useBlockRunner(attempt);
  const last = runner.number === runner.total;
  const question = runner.questions[runner.currentIndex];
  return (
    <div className="flex flex-col gap-4">
      <BlockHeader
        number={runner.number}
        total={runner.total}
        remainingMs={runner.remainingMs}
        answered={runner.answered}
        expected={runner.expected}
        discarded={runner.discardedId !== null}
      >
        <QuestionNavigator
          questions={runner.questions}
          currentIndex={runner.currentIndex}
          isAnswered={(id) => runner.choiceOf(id) !== null}
          discardedId={runner.discardedId}
          onSelect={runner.goTo}
        />
      </BlockHeader>
      {question ? (
        <QuestionCard
          key={question.id}
          index={runner.currentIndex}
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
      ) : null}
      {runner.confirming ? (
        <ConfirmCard runner={runner} last={last} />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {runner.currentIndex > 0 ? (
            <Button variant="ghost" onClick={runner.previous}>
              <Icon name="back" size={18} />
              {t('runner.previousQuestion')}
            </Button>
          ) : (
            <span />
          )}
          {runner.isLastQuestion ? (
            <Button onClick={runner.askConfirm}>{t(last ? 'runner.finish' : 'runner.next')}</Button>
          ) : (
            <Button className="min-w-[200px]" onClick={runner.next}>
              {t('runner.nextQuestion')}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
