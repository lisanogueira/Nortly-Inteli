import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { cardVariants } from '@/shared/ui/card-variants';
import { Icon } from '@/shared/ui/icon';
import type { ChecklistGroup } from '../domain/edital-data';

export interface ChecklistCardProps {
  group: ChecklistGroup;
  defaultOpen: boolean;
  isChecked: (key: string) => boolean;
  onToggle: (key: string) => void;
}

export function ChecklistCard({ group, defaultOpen, isChecked, onToggle }: ChecklistCardProps) {
  const { t } = useTranslation('edital');
  const done = group.items.filter((item) => isChecked(item)).length;
  return (
    <details open={defaultOpen} className={cn(cardVariants(), 'group block')} data-card="">
      <summary className="flex cursor-pointer list-none items-center gap-3 text-body font-extrabold">
        <span className="flex-1">{t(group.id)}</span>
        <span className="text-sm font-bold text-muted">
          {t('checklist.count', { done, total: group.items.length })}
        </span>
        <Icon
          name="chevronRight"
          size={20}
          className="flex-none rotate-90 transition-transform group-open:-rotate-90"
        />
      </summary>
      <ul className="m-0 mt-3 flex list-none flex-col gap-1 p-0 md:gap-2">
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
                    checked ? 'bg-teal-deep text-surface' : 'border-2 border-solid border-control',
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
    </details>
  );
}
