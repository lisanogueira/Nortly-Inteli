export const completedPtBr = {
  kicker: 'Parabéns, {{name}}',
  kickerFallback: 'Parabéns',
  title: 'Fim da trilha',
  hero: {
    title: 'Trilha de {{career}} concluída.',
    stages_one: '{{count}} etapa',
    stages_other: '{{count}} etapas',
    tasks_one: '{{count}} tarefa',
    tasks_other: '{{count}} tarefas',
    body: 'Você fechou {{stages}} e {{tasks}}. Isso fica no seu álbum.',
  },
  sticker: {
    chip: 'Nova figurinha',
    title: 'Trilha completa',
    caption: 'Concluir a trilha',
    action: 'Ver no álbum',
  },
  next: {
    title: 'Próximos passos',
    resume: 'Analisar seu currículo',
    usage_one: '{{count}} uso grátis este mês',
    usage_other: '{{count}} usos este mês',
  },
  back: 'Voltar para a trilha',
  error: {
    title: 'Sem conexão',
    body: 'Não conseguimos carregar o resumo da trilha. Seu progresso está salvo.',
    retry: 'Tentar de novo',
  },
} as const;
