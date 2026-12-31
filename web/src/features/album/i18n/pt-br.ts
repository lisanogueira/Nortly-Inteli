export const albumPtBr = {
  kicker: 'Conquistas',
  title: 'Seu álbum',
  progress: {
    count: '{{unlocked}} de {{total}} figurinhas',
    note: 'Só registro, sem XP.',
    groupCount: '{{unlocked}} de {{total}}',
    label: 'Figurinhas conquistadas',
  },
  groups: {
    habit: 'Hábito',
    study: 'Estudo',
    community: 'Comunidade',
    ai: 'Grandes marcos',
  },
  stickers: {
    welcome: {
      title: 'Boas-vindas',
      rule: 'Montar sua trilha',
      detail:
        'Você montou sua trilha e deu o primeiro passo rumo ao Inteli. A preparação começa aqui.',
    },
    'first-day': {
      title: 'Primeiro dia',
      rule: 'Estudou 1 dia',
      detail:
        'Você estudou pela primeira vez: concluiu uma tarefa ou completou 15 minutos de foco.',
    },
    'fire-week': {
      title: 'Semana de fogo',
      rule: '7 dias seguidos',
      detail: 'Sete dias seguidos de estudo. O hábito começou a pegar.',
    },
    'full-month': {
      title: 'Mês inteiro',
      rule: '30 dias seguidos',
      detail: 'Estude 30 dias seguidos. Vale tarefa concluída ou 15 minutos no timer ou numa sala.',
    },
    'first-task': {
      title: 'Primeira tarefa',
      rule: 'Passou no quiz',
      detail:
        'Concluiu a primeira tarefa da trilha acertando pelo menos dois terços das perguntas do mini quiz.',
    },
    'first-try': {
      title: 'De primeira',
      rule: 'Quiz sem errar',
      detail: 'Acertou todas as perguntas de um mini quiz, sem nenhum erro.',
    },
    'stage-closed': {
      title: 'Etapa fechada',
      rule: 'Concluir uma etapa',
      detail: 'Conclua todas as tarefas de uma etapa da sua trilha.',
    },
    'in-group': {
      title: 'Em grupo',
      rule: '1ª sala de estudo',
      detail: 'Entrou numa sala de estudo e estudou junto com outras pessoas da trilha.',
    },
    'first-post': {
      title: 'Primeiro post',
      rule: 'Publicar na comunidade',
      detail: 'Publique sua primeira conversa na comunidade. Dúvidas contam.',
    },
    'first-simulado': {
      title: 'Primeiro simulado',
      rule: 'Terminar um simulado',
      detail: 'Faça um simulado completo, com os quatro blocos, até o fim.',
    },
    resume: {
      title: 'Primeira revisão',
      rule: 'Figurinha aposentada',
      detail: 'Esta figurinha não faz mais parte do álbum.',
    },
    interview: {
      title: 'Simulado',
      rule: 'Figurinha aposentada',
      detail: 'Esta figurinha não faz mais parte do álbum.',
    },
    'trail-complete': {
      title: 'Trilha completa',
      rule: 'Concluir a trilha',
      detail: 'Conclua todas as etapas da sua trilha. É a figurinha mais rara do álbum.',
    },
  },
  card: {
    number: '{{number}}/{{total}}',
    series: 'Nortly · Série 1',
    backLabel: 'NORTLY',
    rarity: {
      common: 'Comum',
      rare: 'Rara',
      ultra: 'Ultra rara',
    },
  },
  viewer: {
    share: 'Compartilhar na comunidade',
    shareHint: 'Mostre a conquista para quem está na mesma trilha. Vira um post de conquista.',
  },
  share: {
    title: 'Compartilhar conquista',
    body: 'A carta vai junto com a sua mensagem na comunidade.',
    label: 'Mensagem',
    defaultText: 'Consegui a figurinha "{{title}}" no Nortly! Bora junto?',
    submit: 'Publicar',
    cancel: 'Cancelar',
    success: 'Conquista publicada na comunidade',
    error: 'Não deu para publicar. Tente de novo.',
  },
  reveal: {
    label: 'Nova figurinha: {{title}}',
    kicker: 'Nova figurinha!',
    kickerUltra: 'Figurinha ultra rara!',
    body: 'Você conquistou "{{title}}". Ela já está no seu álbum.',
    album: 'Ver no álbum',
    continue: 'Continuar',
    manyTitle_zero: 'Você ganhou {{count}} figurinhas!',
    manyTitle_one: 'Você ganhou {{count}} figurinha!',
    manyTitle_other: 'Você ganhou {{count}} figurinhas!',
    next_zero: 'Próxima (mais {{count}})',
    next_one: 'Próxima (mais {{count}})',
    next_other: 'Próxima (mais {{count}})',
  },
  tile: {
    new: 'Nova',
    unlockedLabel: '{{title}}, conquistada. Ver detalhes.',
    lockedLabel: '{{title}}, bloqueada. Ver como ganhar.',
  },
  dialog: {
    unlocked: 'Conquistada',
    howTo: 'Como ganhar',
    close: 'Fechar',
    goTrail: 'Ir para a trilha',
    goSimulado: 'Ir para o simulado',
    goCommunity: 'Ir para a comunidade',
    goRooms: 'Ver salas de estudo',
    goResume: 'Ir para o Writing Lab',
    goInterview: 'Ir para a trilha',
  },
  empty: {
    title: 'Álbum ainda vazio',
    body: 'As figurinhas aparecem aqui assim que o álbum da sua trilha for liberado.',
  },
  error: {
    title: 'Sem conexão',
    body: 'Não conseguimos carregar seu álbum. Suas figurinhas estão salvas.',
    retry: 'Tentar de novo',
  },
} as const;
