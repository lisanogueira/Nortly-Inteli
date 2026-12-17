export const notificationsPtBr = {
  kicker: 'Avisos do Nortly',
  title: 'Notificações',
  tabsLabel: 'Notificações',
  tabs: { center: 'Central', preferences: 'Preferências', reminder: 'Horário do lembrete' },
  banner: {
    title: 'Seu streak de {{count}} dias acaba hoje.',
    body: 'Faça uma tarefa ou 15 minutos de timer até a meia-noite.',
    cta: 'Fazer agora',
  },
  center: {
    list: 'Notificações recentes',
    yesterdayAt: 'ontem, {{time}}',
    unread: 'Não lida',
    markAll: 'Marcar todas como lidas',
    markError: 'Não deu para marcar como lidas.',
    emptyTitle: 'Nada por aqui',
    emptyBody: 'Quando algo importante acontecer, avisamos aqui. No máximo {{count}} por dia.',
  },
  preferences: {
    title: 'Cada tipo liga e desliga',
    label: 'Tipos de notificação',
    dailyReminder: { title: 'Lembrete diário', body: 'Todo dia às {{time}}' },
    streakAtRisk: {
      title: 'Streak em risco',
      body: 'Aviso às {{time}}, só se o dia ainda não contou',
    },
    communityReplies: {
      title: 'Respostas na comunidade',
      body: 'Quando respondem suas conversas',
    },
    studyRooms: { title: 'Salas de estudo', body: 'Quando uma sala marcada vai começar' },
    limit:
      'Máximo de {{count}} notificações por dia, somando tudo. Nunca enviamos notificação de propaganda. Você pode mudar isso quando quiser.',
    saved: 'Preferência salva.',
    saveError: 'Não deu para salvar. Voltamos ao que estava.',
  },
  browser: {
    title: 'Notificações do navegador',
    granted: 'Permissão concedida. Sem ela não conseguimos lembrar do seu horário.',
    denied:
      'Notificações bloqueadas no navegador. Para ativar, clique no cadeado ao lado do endereço do site e permita notificações.',
    default: 'Ative para lembrarmos do seu horário de estudo e avisarmos antes do streak acabar.',
    unsupported:
      'Este navegador não mostra notificações. Os avisos aparecem dentro do app quando você entrar.',
    enable: 'Ativar',
  },
  reminder: {
    title: 'Que horas você estuda melhor?',
    intro:
      'Avisamos uma vez por dia nesse horário. Se o seu streak estiver em risco, avisamos de novo mais tarde no mesmo dia.',
    options: 'Horário',
    save: 'Salvar horário',
    saved: 'Lembrete marcado para {{time}}.',
    saveError: 'Não deu para salvar o horário. Tente de novo.',
  },
} as const;
