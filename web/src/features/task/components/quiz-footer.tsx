import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { MathText } from '@/shared/ui/math-text';
import type { AnswerCheck } from '../interfaces/task.interface';
import { TaskFooter } from './task-footer';

export interface QuizFooterProps {
  hasSelection: boolean;
  check: AnswerCheck | null;
  checking: boolean;
  isLast: boolean;
  onVerify: () => void;
  onAdvance: () => void;
}

export function QuizFooter(props: QuizFooterProps) {
  const { t } = useTranslation('task');
  const { check } = props;
  const feedback = check ? (
    <div role="status" className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span
        className={`font-display text-t4 font-extrabold ${check.correct ? 'text-teal-deep' : 'text-erro-deep'}`}
      >
        {check.correct ? t('quiz.correct') : t('quiz.wrong')}
      </span>
      <span className="text-body">
        <MathText text={check.explanation} />
      </span>
    </div>
  ) : (
    t('quiz.hint')
  );
  const tone = check ? (check.correct ? 'correct' : 'wrong') : 'default';
  return (
    <TaskFooter hint={feedback} tone={tone}>
      {check ? (
        <Button className="w-full md:w-[300px] md:max-w-[50%]" onClick={props.onAdvance}>
          {props.isLast ? t('quiz.finish') : t('quiz.next')}
        </Button>
      ) : (
        <Button
          className="w-full md:w-[300px] md:max-w-[50%]"
          disabled={!props.hasSelection}
          loading={props.checking}
          onClick={props.onVerify}
        >
          {t('quiz.verify')}
        </Button>
      )}
    </TaskFooter>
  );
}
