import { useTranslation } from 'react-i18next';
import { Chip } from '@/shared/ui/chip';
import type { ProposalStatus } from '../interfaces/proposal.interface';

const tones = {
  review: 'azul',
  approved: 'violet',
  adjust: 'brasa',
  refused: 'erro',
} as const;

export function ProposalStatusChip({ status }: { status: ProposalStatus }) {
  const { t } = useTranslation('adminTrails');
  return <Chip tone={tones[status]}>{t(`proposalStatus.${status}`)}</Chip>;
}
