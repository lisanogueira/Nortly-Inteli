import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import type { QuestionView } from '../interfaces/simulado.interface';

export interface QuestionNavigatorProps {
  questions: QuestionView[];
  currentIndex: number;
  isAnswered: (id: string) => boolean;
  discardedId: string | null;
  onSelect: (index: number) => void;
}

export function QuestionNavigator(props: QuestionNavigatorProps) {
  const { t } = useTranslation('simulado');
  return (
    <nav aria-label={t('runner.navigator')} className="flex flex-wrap gap-2">
      {props.questions.map((question, index) => {
        const current = index === props.currentIndex;
        const discarded = props.discardedId === question.id;
        const answered = props.isAnswered(question.id);
        const status = discarded
          ? t('runner.statusDiscarded')
          : answered
            ? t('runner.statusAnswered')
            : t('runner.statusBlank');
        return (
          <button
            key={question.id}
            type="button"
            aria-current={current ? 'step' : undefined}
            aria-label={`${t('runner.question', { number: index + 1 })}, ${status}`}
            onClick={() => {
              props.onSelect(index);
            }}
            className={cn(
              'flex size-10 cursor-pointer items-center justify-center rounded-14 border-2 border-solid text-lab font-extrabold',
              current ? 'border-ink' : 'border-transparent',
              discarded && 'bg-brasa-tint text-brasa-deep line-through',
              !discarded && answered && 'bg-teal-tint text-teal-deep',
              !discarded && !answered && 'bg-sunken text-ink-2',
            )}
          >
            {index + 1}
          </button>
        );
      })}
    </nav>
  );
}
