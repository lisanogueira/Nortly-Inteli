import { useTranslation } from 'react-i18next';

export function useAuditActionLabel(): (action: string) => string {
  const { t } = useTranslation('admin');
  return (action) => t(`actions.${action}`, { defaultValue: action });
}
