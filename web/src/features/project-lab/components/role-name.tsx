import { useTranslation } from 'react-i18next';
import type { GroupRole } from '../interfaces/project-lab.interface';

export function RoleName({ role }: { role: GroupRole }) {
  const { t } = useTranslation('projectLab');
  return <>{t(`roles.items.${role}.name`)}</>;
}
