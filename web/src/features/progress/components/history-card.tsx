import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { IconTile, type IconTileProps } from '@/shared/ui/icon-tile';
import type { HistoryDay, HistoryEntry, HistoryKind } from '../interfaces/progress.interface';

const kindTile: Record<HistoryKind, Pick<IconTileProps, 'icon' | 'tone'>> = {
  task: { icon: 'check', tone: 'teal' },
  timer: { icon: 'timer', tone: 'sunken' },
  bonus: { icon: 'gift', tone: 'brasa' },
  stage: { icon: 'star', tone: 'violet' },
};

function HistoryRow({ entry }: { entry: HistoryEntry }) {
  const { t } = useTranslation('progress');
  const tile = kindTile[entry.kind];
  return (
    <li className="flex min-h-[68px] items-center gap-3 border-b border-solid border-line py-2 last:border-b-0">
      <IconTile icon={tile.icon} tone={tile.tone} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-lab font-bold">{entry.title}</span>
        <span className="text-sm text-muted">{entry.detail}</span>
      </span>
      {entry.xp > 0 ? (
        <span className="font-mono text-sm text-brasa-deep">
          {t('history.xp', { xp: formatNumber(entry.xp) })}
        </span>
      ) : (
        <Chip tone="brasa" icon="flame">
          {t('history.streak')}
        </Chip>
      )}
    </li>
  );
}

const daysOnPhone = 3;

export interface HistoryCardProps {
  days: HistoryDay[];
  timerMinutes: number;
}

export function HistoryCard({ days, timerMinutes }: HistoryCardProps) {
  const { t } = useTranslation('progress');
  const [expanded, setExpanded] = useState(false);
  return (
    <Card className="min-w-0 flex-[2_1_420px] gap-4">
      <div className="flex flex-col">
        <h2 className="text-t2 font-extrabold">{t('history.title')}</h2>
        <span className="text-sm text-muted">{t('history.subtitle')}</span>
      </div>
      {days.length === 0 ? (
        <p className="text-sm text-ink-2">{t('history.empty', { minutes: timerMinutes })}</p>
      ) : (
        days.map((day, index) => (
          <section
            key={day.date}
            aria-label={day.label}
            className={cn(
              'flex-col gap-1 md:flex',
              expanded || index < daysOnPhone ? 'flex' : 'hidden',
            )}
          >
            <h3 className="font-mono text-sm font-medium tracking-[0.06em] text-muted uppercase">
              {day.label}
            </h3>
            <ul className="m-0 flex list-none flex-col p-0">
              {day.entries.map((entry) => (
                <HistoryRow key={entry.id} entry={entry} />
              ))}
            </ul>
          </section>
        ))
      )}
      {!expanded && days.length > daysOnPhone ? (
        <Button
          variant="ghost"
          block
          className="md:hidden"
          onClick={() => {
            setExpanded(true);
          }}
        >
          {t('history.showAll')}
        </Button>
      ) : null}
    </Card>
  );
}
