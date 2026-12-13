import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import type { ReminderFormController } from '../hooks/use-reminder-form';

export interface ReminderTimeCardProps {
  reminder: ReminderFormController;
}

export function ReminderTimeCard({ reminder }: ReminderTimeCardProps) {
  const { t } = useTranslation('profile');
  return (
    <Card className="max-w-[860px] gap-4">
      <h2 className="text-t2 font-extrabold">{t('notifications.reminder.title')}</h2>
      <p className="text-lead text-ink-2">{t('notifications.reminder.intro')}</p>
      <form noValidate onSubmit={reminder.submit} className="flex flex-col gap-4">
        <div
          role="radiogroup"
          aria-label={t('notifications.reminder.options')}
          className="flex flex-wrap gap-2.5"
        >
          {reminder.options.map((time) => (
            <button
              key={time}
              type="button"
              role="radio"
              aria-checked={reminder.selected === time}
              onClick={() => {
                reminder.pick(time);
              }}
              className={cn(
                'box-border min-h-14 cursor-pointer rounded-28 border-[3px] border-solid bg-surface px-7 font-mono text-[20px] font-extrabold text-ink',
                reminder.selected === time ? 'border-ink' : 'border-line',
              )}
            >
              {time}
            </button>
          ))}
        </div>
        <div>
          <Button type="submit" loading={reminder.saving}>
            {t('notifications.reminder.save')}
          </Button>
        </div>
      </form>
    </Card>
  );
}
