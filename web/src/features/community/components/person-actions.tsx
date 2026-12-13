import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';

export interface PersonActionsProps {
  name: string;
  onBlock: () => void;
  onReport: () => void;
}

export function PersonActions({ name, onBlock, onReport }: PersonActionsProps) {
  const { t } = useTranslation('community');
  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="secondary" onClick={onBlock}>
        {t('person.block', { name })}
      </Button>
      <Button variant="secondary" onClick={onReport}>
        {t('person.report')}
      </Button>
    </div>
  );
}
