import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Callout } from '@/shared/ui/callout';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { EssayVersion } from '../interfaces/writing-lab.interface';
import { CriterionCard } from './criterion-card';

export interface ReviewPanelProps {
  version: EssayVersion | undefined;
  versions: number[];
  onSelect: (number: number) => void;
  canReview: boolean;
  reviewing: boolean;
  onReview: () => void;
  disclaimer: string;
}

export function ReviewPanel(props: ReviewPanelProps) {
  const { t } = useTranslation('writingLab');
  const { version } = props;
  return (
    <Card padding="lg">
      <h2 className="m-0 text-t3 font-extrabold">{t('review.title')}</h2>
      <Callout icon="info" tone="azul">
        {props.disclaimer}
      </Callout>
      {props.versions.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {props.versions.map((number) => (
            <Button
              key={number}
              size="sm"
              variant={number === version?.number ? 'ink' : 'secondary'}
              onClick={() => {
                props.onSelect(number);
              }}
            >
              {t('review.version', { number })}
            </Button>
          ))}
        </div>
      ) : null}
      {version === undefined ? (
        <p className="m-0 text-body text-ink-2">{t('review.empty')}</p>
      ) : null}
      {version?.review === null ? (
        <div className="flex flex-col items-start gap-3">
          <p className="m-0 text-body text-ink-2">{t('review.pending')}</p>
          <Button loading={props.reviewing} disabled={!props.canReview} onClick={props.onReview}>
            {t('review.request')}
          </Button>
        </div>
      ) : null}
      {version?.review ? (
        <div className="flex flex-col gap-4">
          <p className="m-0 text-body">{version.review.summary}</p>
          <div className="flex flex-col gap-2">
            <span className="text-lab font-bold">{t('review.structure')}</span>
            <div className="flex flex-wrap gap-2">
              {version.review.structure.map((move) => (
                <Chip
                  key={move.move}
                  tone={move.present ? 'teal' : 'neutral'}
                  icon={move.present ? 'check' : 'close'}
                >
                  {t(`moves.${move.move}`)}
                </Chip>
              ))}
            </div>
          </div>
          <div className="grid gap-3">
            {version.review.criteria.map((criterion) => (
              <CriterionCard key={criterion.key} criterion={criterion} />
            ))}
          </div>
          {version.review.nextSteps.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <span className="text-lab font-bold">{t('review.nextSteps')}</span>
              <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm text-ink-2">
                {version.review.nextSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
