import { Trans, useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Segmented } from '@/shared/ui/segmented';
import type { StageResourceTab } from '../hooks/use-stage-page';
import type { StageDetails, StageMaterial } from '../interfaces/stage.interface';
import { ResourceRow } from './resource-row';

export interface StageResourcesCardProps {
  stage: StageDetails;
  tab: StageResourceTab;
  onTabChange: (tab: StageResourceTab) => void;
}

function useMaterialDetail() {
  const { t } = useTranslation('trail');
  return (material: StageMaterial): string => {
    const duration =
      material.durationMinutes < 60
        ? t('stageDetails.resources.minutes', { count: material.durationMinutes })
        : t('stageDetails.resources.hours', { count: Math.round(material.durationMinutes / 60) });
    return [t(`stageDetails.resources.kind.${material.kind}`), duration, material.source].join(
      ' · ',
    );
  };
}

export function StageResourcesCard({ stage, tab, onTabChange }: StageResourcesCardProps) {
  const { t } = useTranslation('trail');
  const detailOf = useMaterialDetail();
  const hasAffiliate = stage.materials.some((material) => material.affiliate);
  return (
    <Card className="gap-4">
      <Segmented
        label={t('stageDetails.resources.label')}
        value={tab}
        onChange={onTabChange}
        options={[
          { value: 'materials', label: t('stageDetails.resources.materials') },
          { value: 'certifications', label: t('stageDetails.resources.certifications') },
        ]}
      />
      {tab === 'materials' ? (
        <>
          {stage.materials.length === 0 ? (
            <p className="text-sm text-muted">{t('stageDetails.resources.emptyMaterials')}</p>
          ) : (
            <div className="flex flex-col">
              {stage.materials.map((material) => (
                <ResourceRow
                  key={material.id}
                  title={material.title}
                  detail={detailOf(material)}
                  url={material.url}
                  price={material.price}
                  affiliate={material.affiliate}
                />
              ))}
            </div>
          )}
          {hasAffiliate ? (
            <span className="text-sm text-muted">
              <Trans
                i18nKey="stageDetails.resources.affiliate"
                ns="trail"
                components={{ strong: <b className="text-ink-2" /> }}
              />
            </span>
          ) : null}
        </>
      ) : stage.certifications.length === 0 ? (
        <p className="text-sm text-muted">{t('stageDetails.resources.emptyCertifications')}</p>
      ) : (
        <div className="flex flex-col">
          {stage.certifications.map((certification) => (
            <ResourceRow
              key={certification.id}
              title={certification.name}
              detail={certification.issuer}
              url={certification.url}
              price={certification.price}
              affiliate={false}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
