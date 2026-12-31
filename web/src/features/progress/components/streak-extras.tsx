import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { ActivityGrid } from '@/shared/ui/activity-grid';
import { Card } from '@/shared/ui/card';
import { IconTile } from '@/shared/ui/icon-tile';
import type { IconTileProps } from '@/shared/ui/icon-tile';
import type { ProgressOverview } from '../interfaces/progress.interface';

const earnRowClass =
  'flex min-h-16 items-center gap-3.5 border-t py-2 border-solid border-line text-ink no-underline first:border-t-0';

const legendClass = ['bg-sunken', 'bg-heat-1', 'bg-heat-2', 'bg-teal'] as const;

function ActivityCard({ overview }: { overview: ProgressOverview }) {
  const { t } = useTranslation('progress');
  const activeDays = overview.activity.filter((level) => level > 0).length;
  return (
    <Card className="min-w-0 flex-[1.2_1_340px] gap-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-t2 font-extrabold">{t('streak.title')}</h2>
        <span className="font-mono text-sm text-muted">
          {t('streak.daysOf', { active: activeDays, total: overview.activity.length })}
        </span>
      </div>
      <div className="flex flex-col gap-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-6">
        <ActivityGrid
          levels={overview.activity}
          label={t('streak.gridLabel')}
          className="w-full max-w-[300px] flex-none sm:w-60"
        />
        <div className="flex min-w-0 flex-col gap-3 sm:flex-[1_1_170px]">
          <span className="hidden text-lead text-ink-2 md:block">
            {t('streak.rule', { minutes: overview.timerMinutes })}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted">{t('streak.less')}</span>
            {legendClass.map((tone) => (
              <i key={tone} className={`block size-[18px] rounded-6 ${tone}`} />
            ))}
            <span className="text-sm text-muted">{t('streak.more')}</span>
          </div>
        </div>
      </div>
    </Card>
  );
}

interface EarnRow {
  key: string;
  icon: IconTileProps['icon'];
  tone: IconTileProps['tone'];
  title: string;
  value: string;
  to?: '/timer';
}

function EarnCard({ overview }: { overview: ProgressOverview }) {
  const { t } = useTranslation('progress');
  const rows: EarnRow[] = [
    { key: 'task', icon: 'check', tone: 'teal', title: t('earn.task'), value: t('earn.taskValue') },
    {
      key: 'stage',
      icon: 'flag',
      tone: 'violet',
      title: t('earn.stage'),
      value: t('earn.stageValue'),
    },
    {
      key: 'streak',
      icon: 'flame',
      tone: 'brasa',
      title: t('earn.streak', { count: overview.bonus.everyDays }),
      value: t('earn.streakValue', { xp: overview.bonus.xp }),
    },
    {
      key: 'timer',
      icon: 'sun',
      tone: 'sunken',
      title: t('earn.timer', { minutes: overview.timerMinutes }),
      value: t('earn.timerValue'),
      to: '/timer',
    },
  ];
  return (
    <Card className="min-w-0 flex-[1_1_300px] gap-1">
      <h2 className="mb-1.5 text-t2 font-extrabold">{t('earn.title')}</h2>
      <ul className="m-0 flex list-none flex-col p-0">
        {rows.map((row) => {
          const content = (
            <>
              <IconTile icon={row.icon} tone={row.tone} iconSize={24} />
              <span className="min-w-0 flex-1 text-lab font-bold">{row.title}</span>
              <span className="max-w-1/2 text-right font-mono text-btn-sm">{row.value}</span>
            </>
          );
          return (
            <li key={row.key}>
              {row.to ? (
                <Link to={row.to} className={earnRowClass}>
                  {content}
                </Link>
              ) : (
                <div className={earnRowClass}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export interface StreakExtrasProps {
  overview: ProgressOverview;
}

export function StreakExtras({ overview }: StreakExtrasProps) {
  return (
    <div className="flex flex-none flex-wrap items-start gap-5">
      <ActivityCard overview={overview} />
      <EarnCard overview={overview} />
    </div>
  );
}
