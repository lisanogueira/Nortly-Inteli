import { useTranslation } from 'react-i18next';
import { Chip } from '@/shared/ui/chip';
import type { UserStatus } from '../interfaces/user.interface';

export function UserStatusChip({ status }: { status: UserStatus }) {
  const { t } = useTranslation('adminUsers');
  return <Chip tone={status === 'open' ? 'teal' : 'erro'}>{t(`statuses.${status}`)}</Chip>;
}
