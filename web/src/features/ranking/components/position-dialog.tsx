import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatXp } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Icon } from '@/shared/ui/icon';
import type { IconName } from '@/shared/ui/icon-registry';
import type { WeeklyRanking } from '../interfaces/ranking.interface';

const toneClass = { teal: 'text-teal-deep', brasa: 'text-brasa-deep' } as const;

function DetailRow({
  icon,
  tone,
  title,
  hint,
}: {
  icon: IconName;
  tone: keyof typeof toneClass;
  title: ReactNode;
  hint: ReactNode;
}) {
  return (
    <li className="flex min-h-16 items-center gap-3.5 border-b border-solid border-line py-3 last:border-b-0">
      <Icon name={icon} className={toneClass[tone]} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-lab font-bold">{title}</span>
        <span className="text-sm text-muted">{hint}</span>
      </span>
    </li>
  );
}

function TargetRow({ ranking }: { ranking: WeeklyRanking }) {
  const { t } = useTranslation('ranking');
  const { target, nextTaskXp } = ranking;
  if (!target) {
    return (
      <DetailRow
        icon="trophy"
        tone="teal"
        title={t('detail.leader')}
        hint={t('detail.leaderHint')}
      />
    );
  }
  const passes = nextTaskXp !== null && nextTaskXp >= target.xpNeeded;
  return (
    <DetailRow
      icon="trophy"
      tone="teal"
      title={t('detail.target', { xp: formatXp(target.xpNeeded), position: target.position })}
      hint={passes ? t('detail.targetNextTask', { xp: nextTaskXp }) : t('detail.targetTasks')}
    />
  );
}

export interface PositionDialogProps {
  open: boolean;
  ranking: WeeklyRanking;
  onClose: () => void;
}

export function PositionDialog({ open, ranking, onClose }: PositionDialogProps) {
  const { t } = useTranslation('ranking');
  return (
    <Dialog
      open={open}
      title={t('detail.title', { position: ranking.me.position })}
      onClose={onClose}
    >
      <ul className="m-0 flex list-none flex-col rounded-20 bg-sunken px-4 py-1">
        <DetailRow
          icon="bolt"
          tone="brasa"
          title={t('detail.weekly', { xp: formatXp(ranking.me.xp) })}
          hint={t('detail.weeklyHint')}
        />
        <TargetRow ranking={ranking} />
      </ul>
      <p className="text-sm text-ink-2">{t('detail.body')}</p>
      <p className="text-sm text-muted">{t('detail.resetsIn', { count: ranking.resetsInDays })}</p>
      <Button block onClick={onClose}>
        {t('detail.close')}
      </Button>
    </Dialog>
  );
}
