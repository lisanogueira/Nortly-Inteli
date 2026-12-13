import { useTranslation } from 'react-i18next';
import { Chip } from '@/shared/ui/chip';
import type { CriterionLevel } from '../interfaces/writing-lab.interface';

const toneByLevel = { forte: 'teal', em_desenvolvimento: 'brasa', atencao: 'erro' } as const;

export function LevelChip({ level }: { level: CriterionLevel }) {
  const { t } = useTranslation('writingLab');
  return <Chip tone={toneByLevel[level]}>{t(`levels.${level}`)}</Chip>;
}
