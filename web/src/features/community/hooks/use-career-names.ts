import { useTranslation } from 'react-i18next';
import { useCareers } from '@/features/onboarding';

export interface CareerOption {
  id: string;
  name: string;
}

export interface CareerNames {
  options: CareerOption[];
  nameOf: (careerId: string) => string;
  tagName: (tag: string) => string;
}

export function useCareerNames(): CareerNames {
  const { t } = useTranslation('community');
  const { careers } = useCareers();
  const options = careers.map((career) => ({ id: career.id, name: career.name }));
  const nameOf = (careerId: string) =>
    options.find((option) => option.id === careerId)?.name ?? careerId;
  return {
    options,
    nameOf,
    tagName: (tag) => (tag === 'duvida' || tag === 'conquista' ? t(`tags.${tag}`) : nameOf(tag)),
  };
}
