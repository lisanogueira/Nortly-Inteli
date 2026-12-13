export const featureFlagKeys = ['resume_analysis', 'interview', 'room_creation'] as const;

export type FeatureFlagKey = (typeof featureFlagKeys)[number];

export interface FeatureFlagDescription {
  label: string;
  detail: string;
}

export const featureFlagDescriptions: Record<FeatureFlagKey, FeatureFlagDescription> = {
  resume_analysis: {
    label: 'Análise de currículo',
    detail: 'Novas análises de currículo. Resultados já salvos continuam acessíveis.',
  },
  interview: {
    label: 'Simulador de entrevista',
    detail: 'Novas entrevistas. Uma entrevista já iniciada pode ser concluída.',
  },
  room_creation: {
    label: 'Criação de salas',
    detail: 'Novas salas de estudo. Salas já criadas continuam abertas.',
  },
};
