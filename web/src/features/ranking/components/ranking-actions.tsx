import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';

export interface RankingActionsProps {
  expanded: boolean;
  expandable: boolean;
  topSize: number;
  onToggleExpanded: () => void;
}

export function RankingActions(props: RankingActionsProps) {
  const { t } = useTranslation('ranking');
  if (!props.expandable) return null;
  return (
    <div className="flex">
      <Button
        variant="secondary"
        size="sm"
        aria-expanded={props.expanded}
        onClick={props.onToggleExpanded}
      >
        {props.expanded ? t('actions.collapse') : t('actions.expand', { count: props.topSize })}
      </Button>
    </div>
  );
}
