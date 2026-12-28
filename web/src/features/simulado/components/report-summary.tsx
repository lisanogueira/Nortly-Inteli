import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/shared/lib/format';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Callout } from '@/shared/ui/callout';
import { Card } from '@/shared/ui/card';
import { ProgressBar } from '@/shared/ui/progress-bar';
import type { SimuladoReport } from '../interfaces/simulado.interface';

function difficultyKey(
  difficulty: number,
): 'report.difficulty.1' | 'report.difficulty.2' | 'report.difficulty.3' {
  if (difficulty >= 3) return 'report.difficulty.3';
  return difficulty === 2 ? 'report.difficulty.2' : 'report.difficulty.1';
}

export function ReportSummary({ report }: { report: SimuladoReport }) {
  const { t } = useTranslation('simulado');
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Card padding="lg">
        <span className="text-lab font-bold text-ink-2">{t('report.score')}</span>
        <span className="text-t1 font-extrabold">{formatNumber(report.score)}</span>
        <Callout icon="info" tone="neutral">
          {t('rules.estimate')}
        </Callout>
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="text-ink-2">
              <th className="py-1">{t('report.table.block')}</th>
              <th className="py-1">{t('report.table.track')}</th>
              <th className="py-1">{t('report.table.correct')}</th>
              <th className="py-1">{t('report.table.counted')}</th>
            </tr>
          </thead>
          <tbody>
            {report.blocks.map((block) => (
              <tr key={block.number}>
                <td className="py-1 font-bold">{block.number}</td>
                <td className="py-1">{t(difficultyKey(block.difficulty))}</td>
                <td className="py-1">{`${String(block.correct)}/${String(block.discarded ? block.total - 1 : block.total)}`}</td>
                <td className="py-1">
                  {block.counted}
                  {block.penalty ? ` · ${t('report.penalty')}` : ''}
                  {block.submitted ? '' : ` · ${t('report.timeout')}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card padding="lg">
        <h2 className="m-0 text-t3 font-extrabold">{t('report.areas')}</h2>
        <div className="flex flex-col gap-3">
          {report.areas.map((area) => {
            const label = `${t(`areas.${area.area}`)}: ${String(area.correct)}/${String(area.total)}`;
            return (
              <div key={area.area} className="flex flex-col gap-1">
                <span className="text-sm font-bold">{label}</span>
                <ProgressBar value={(area.correct / area.total) * 100} label={label} />
              </div>
            );
          })}
        </div>
        {report.recommendedStages.length > 0 ? (
          <div className="flex flex-col gap-2">
            <span className="text-lab font-bold">{t('report.recommended')}</span>
            <span className="text-sm text-ink-2">
              {t('report.weakAreas', {
                areas: report.areas
                  .filter((area) => area.correct / area.total < 0.6)
                  .map((area) => t(`areas.${area.area}`))
                  .join(', '),
              })}
            </span>
            <div className="flex flex-wrap gap-2">
              {report.recommendedStages.map((stageId) => (
                <Link
                  key={stageId}
                  to="/etapas/$stageId"
                  params={{ stageId }}
                  className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                >
                  {t(`stages.${stageId}`, { defaultValue: stageId })}
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
