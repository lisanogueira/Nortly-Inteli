import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui/card';
import { groupRoles } from '../domain/phases';
import type { GroupRole } from '../interfaces/project-lab.interface';

export interface RolePickerProps {
  value: GroupRole;
  onChange: (role: GroupRole) => void;
}

export function RolePicker({ value, onChange }: RolePickerProps) {
  const { t } = useTranslation('projectLab');
  return (
    <Card padding="lg">
      <h2 className="m-0 text-t3 font-extrabold">{t('roles.title')}</h2>
      <p className="m-0 text-sm text-ink-2">{t('roles.lead')}</p>
      <div role="radiogroup" aria-label={t('roles.title')} className="grid gap-2 sm:grid-cols-2">
        {groupRoles.map((role) => (
          <button
            key={role}
            type="button"
            role="radio"
            aria-checked={value === role}
            onClick={() => {
              onChange(role);
            }}
            className={cn(
              'flex cursor-pointer flex-col gap-1 rounded-16 border-2 border-solid bg-surface p-3 text-left',
              value === role ? 'border-teal' : 'border-control',
            )}
          >
            <span className="text-body font-extrabold">{t(`roles.items.${role}.name`)}</span>
            <span className="text-sm text-ink-2">{t(`roles.items.${role}.body`)}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}
