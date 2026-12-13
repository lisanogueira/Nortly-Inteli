import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { locateIssue } from '../domain/publish-issues';
import type { DraftIssue } from '../interfaces/draft.interface';

export function IssuesPanel({
  issues,
  source,
  onSelectStage,
}: {
  issues: DraftIssue[];
  source: 'local' | 'server';
  onSelectStage: (index: number) => void;
}) {
  const { t } = useTranslation('adminTrails');
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-t2 font-extrabold">{t('issuesTitle')}</h2>
      <p className="text-sm text-muted">{t(source === 'local' ? 'issuesLocal' : 'issuesServer')}</p>
      {issues.length === 0 ? (
        <p className="text-ink-2">{t('issuesNone')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {issues.map((issue, index) => {
            const place = locateIssue(issue.path);
            const stage = place.stage;
            const label =
              stage === null
                ? t('issueGeneral')
                : place.task === null
                  ? t('issuePlace', { stage: stage + 1 })
                  : t('issuePlaceTask', { stage: stage + 1, task: place.task + 1 });
            return (
              <li key={`${issue.path.join('.')}-${issue.code}-${index}`}>
                <button
                  type="button"
                  disabled={stage === null}
                  className="w-full cursor-pointer rounded-16 bg-sunken p-3 text-left disabled:cursor-default"
                  onClick={() => {
                    if (stage !== null) onSelectStage(stage);
                  }}
                >
                  <strong>{label}</strong>
                  <span className="block text-ink-2">
                    {t(`issues.${issue.code}`, { defaultValue: issue.message })}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
