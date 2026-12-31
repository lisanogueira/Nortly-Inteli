import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';
import type { IconName } from '@/shared/ui/icon-registry';

export interface RulesCardProps {
  resumeLabel: boolean;
  loading: boolean;
  onStart: () => void;
}

const factKeys = ['questions', 'discard', 'time', 'adaptive'] as const;
const ruleIcons: { key: 'penalty' | 'noBack' | 'tools'; icon: IconName }[] = [
  { key: 'penalty', icon: 'warning' },
  { key: 'noBack', icon: 'lock' },
  { key: 'tools', icon: 'edit' },
];

export function RulesCard({ resumeLabel, loading, onStart }: RulesCardProps) {
  const { t } = useTranslation('simulado');
  return (
    <Card className="gap-4 md:gap-6 md:p-8">
      <div className="grid grid-cols-3 gap-2 md:grid-cols-2 md:gap-3">
        {factKeys.map((key) => (
          <div
            key={key}
            className={cn(
              'min-w-0 flex-col gap-0.5 rounded-16 bg-teal-tint px-2.5 py-2.5 md:flex md:rounded-22 md:px-4 md:py-3',
              key === 'adaptive' ? 'hidden' : 'flex',
            )}
          >
            <span className="font-display text-[20px] leading-tight font-extrabold break-words text-teal-deep sm:text-t3">
              {t(`rules.facts.${key}.value`)}
            </span>
            <span className="text-xs text-ink-2 md:text-sm">{t(`rules.facts.${key}.label`)}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        <h2 className="m-0 hidden text-lab font-extrabold md:block">{t('rules.title')}</h2>
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {ruleIcons.map(({ key, icon }) => (
            <li key={key} className="flex items-center gap-3 text-body">
              <span className="flex size-8 flex-none items-center justify-center rounded-full bg-sunken text-ink-2">
                <Icon name={icon} size={18} />
              </span>
              {t(`rules.items.${key}`)}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button loading={loading} onClick={onStart} className="w-full sm:w-auto">
          {t(resumeLabel ? 'rules.resume' : 'rules.start')}
        </Button>
        <span className="text-sm text-muted">{t('rules.estimate')}</span>
      </div>
    </Card>
  );
}
