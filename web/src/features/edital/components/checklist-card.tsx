import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';
import type { ChecklistGroup } from '../domain/edital-data';

export interface ChecklistCardProps {
  group: ChecklistGroup;
  isChecked: (key: string) => boolean;
  onToggle: (key: string) => void;
}

export function ChecklistCard({ group, isChecked, onToggle }: ChecklistCardProps) {
  const { t } = useTranslation('edital');
  return (
    <Card padding="md">
      <h3 className="m-0 text-body font-extrabold">{t(group.id)}</h3>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {group.items.map((item) => {
          const key = item;
          const checked = isChecked(key);
          return (
            <li key={key}>
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => {
                  onToggle(key);
                }}
                className="flex w-full cursor-pointer items-start gap-3 rounded-16 border-0 bg-transparent p-2 text-left text-sm text-ink hover:bg-sunken"
              >
                <span
                  className={cn(
                    'mt-0.5 flex size-5 flex-none items-center justify-center rounded-6',
                    checked ? 'bg-teal-deep text-surface' : 'bg-sunken',
                  )}
                >
                  {checked ? <Icon name="check" size={14} strokeWidth={3} /> : null}
                </span>
                <span className={cn(checked ? 'text-ink-2 line-through' : '')}>{t(item)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
