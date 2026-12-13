import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { TaskFooter } from './task-footer';

export interface QuizFooterProps {
  hasSelection: boolean;
  checked: boolean;
  checking: boolean;
  isLast: boolean;
  onVerify: () => void;
  onAdvance: () => void;
}

export function QuizFooter(props: QuizFooterProps) {
  const { t } = useTranslation('task');
  return (
    <TaskFooter hint={props.checked ? t('quiz.hintChecked') : t('quiz.hint')}>
      {props.checked ? (
        <Button className="w-[300px] max-w-[50%]" onClick={props.onAdvance}>
          {props.isLast ? t('quiz.finish') : t('quiz.next')}
        </Button>
      ) : (
        <Button
          className="w-[300px] max-w-[50%]"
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
