import { useTranslation } from 'react-i18next';

export function useAuditTargetLabel(): (type: string) => string {
  const { t } = useTranslation('admin');
  return (type) => t(`targets.${type}`, { defaultValue: type });
}
