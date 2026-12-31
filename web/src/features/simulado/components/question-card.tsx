import { useTranslation } from 'react-i18next';
import { MathText } from '@/shared/ui/math-text';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui/card';
import type { QuestionView } from '../interfaces/simulado.interface';

export interface QuestionCardProps {
  index: number;
  question: QuestionView;
  choice: number | null;
  discarded: boolean;
  onChoose: (choice: number) => void;
  onToggleDiscard: () => void;
}

const letters = ['A', 'B', 'C', 'D', 'E'];

export function QuestionCard(props: QuestionCardProps) {
  const { t } = useTranslation('simulado');
  const { question, discarded } = props;
  return (
    <Card padding="sm" tone={discarded ? 'sunken' : 'default'}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-lab font-bold text-ink-2">
          {t('runner.question', { number: props.index + 1 })}
        </span>
        <button
          type="button"
          aria-pressed={discarded}
          onClick={props.onToggleDiscard}
          className={cn(
            'cursor-pointer rounded-full border-0 px-3.5 py-1.5 text-chip font-bold',
            discarded ? 'bg-brasa-tint text-brasa-deep' : 'bg-sunken text-ink-2 hover:bg-line',
          )}
        >
          {t(discarded ? 'runner.discarded' : 'runner.discard')}
        </button>
      </div>
      <p className={cn('m-0 text-body', discarded ? 'text-muted' : 'text-ink')}>
        <MathText text={question.prompt} />
      </p>
      <div role="radiogroup" aria-label={t('runner.options')} className="flex flex-col gap-2">
        {question.options.map((option, index) => {
          const selected = props.choice === index;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={discarded}
              onClick={() => {
                props.onChoose(index);
              }}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-16 border-2 border-solid px-4 py-2.5 text-left text-body disabled:cursor-not-allowed disabled:opacity-60',
                selected ? 'border-teal-deep bg-teal-tint' : 'border-control bg-surface',
              )}
            >
              <span className="font-extrabold">{letters[index]}</span>
              <span>
                <MathText text={option} />
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
