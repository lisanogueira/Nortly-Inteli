import { useTranslation } from 'react-i18next';
import type { PlanTier } from '@/features/auth';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { IconTile } from '@/shared/ui/icon-tile';
import type { ToolUsage } from '../interfaces/ai-tools.interface';
import { CheckList } from './check-list';
import { UsageChip } from './usage-chip';

export interface InterviewIntroProps {
  usage: ToolUsage;
  tier: PlanTier;
  questionCount: number;
  maxMinutes: number;
  answerSeconds: number;
  onStart: () => void;
}

export function InterviewIntro({
  usage,
  tier,
  questionCount,
  maxMinutes,
  answerSeconds,
  onStart,
}: InterviewIntroProps) {
  const { t } = useTranslation('aiTools');
  const items = [
    t('interview.intro.questions', { count: questionCount, minutes: maxMinutes }),
    t('interview.intro.perAnswer', { seconds: answerSeconds }),
    t('interview.intro.result'),
    t('interview.intro.audio'),
  ];
  return (
    <Card className="max-w-[860px] gap-4">
      <IconTile icon="microphone" tone="azulTint" size="lg" iconSize={32} />
      <h2 className="text-t2 font-extrabold">{t('interview.intro.title')}</h2>
      <p className="text-lead text-ink-2">{t('interview.intro.body')}</p>
      <CheckList items={items} size="lg" />
      <UsageChip usage={usage} tier={tier} />
      <div className="flex flex-wrap gap-3">
        <Button onClick={onStart}>{t('interview.intro.start')}</Button>
      </div>
    </Card>
  );
}
