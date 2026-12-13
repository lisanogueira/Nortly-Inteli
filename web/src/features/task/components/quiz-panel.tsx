import { useTranslation } from 'react-i18next';
import { OptionCard, type OptionCardState } from '@/shared/ui/option-card';
import type { AnswerCheck, QuizQuestion } from '../interfaces/task.interface';

export interface QuizPanelProps {
  taskTitle: string;
  question: QuizQuestion;
  index: number;
  total: number;
  selectedOptionId: string | null;
  check: AnswerCheck | null;
  checkFailed: boolean;
  onSelect: (optionId: string) => void;
}

const firstMarkerCode = 65;

function optionState(
  optionId: string,
  selectedOptionId: string | null,
  check: AnswerCheck | null,
): OptionCardState {
  if (check) {
    if (optionId === check.correctOptionId) return 'correct';
    if (optionId === selectedOptionId) return 'wrong';
    return 'idle';
  }
  return optionId === selectedOptionId ? 'selected' : 'idle';
}

export function QuizPanel(props: QuizPanelProps) {
  const { t } = useTranslation('task');
  const { question, check } = props;
  return (
    <>
      <span className="text-kick font-semibold text-muted">
        {t('quiz.kicker', { title: props.taskTitle, index: props.index + 1, total: props.total })}
      </span>
      <h1 className="text-page font-extrabold tracking-[-0.02em]">{question.prompt}</h1>
      <div role="radiogroup" aria-label={question.prompt} className="flex flex-col gap-3">
        {question.options.map((option, optionIndex) => (
          <OptionCard
            key={option.id}
            marker={String.fromCharCode(firstMarkerCode + optionIndex)}
            state={optionState(option.id, props.selectedOptionId, check)}
            disabled={check !== null}
            onSelect={() => {
              props.onSelect(option.id);
            }}
          >
            {option.label}
          </OptionCard>
        ))}
      </div>
      {check ? (
        <div
          role="status"
          className={`flex flex-col gap-0.5 rounded-22 px-[22px] py-[18px] ${check.correct ? 'bg-teal-tint' : 'bg-erro-tint'}`}
        >
          <span
            className={`font-display text-t4 font-extrabold ${check.correct ? 'text-teal-deep' : 'text-erro-deep'}`}
          >
            {check.correct ? t('quiz.correct') : t('quiz.wrong')}
          </span>
          <span className="text-body">{check.explanation}</span>
        </div>
      ) : null}
      {props.checkFailed ? (
        <p role="alert" className="text-sm text-erro-deep">
          {t('quiz.checkFailed')}
        </p>
      ) : null}
    </>
  );
}
