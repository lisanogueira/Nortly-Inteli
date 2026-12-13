export const commonPtBr = {
  brand: 'nortly',
  actions: {
    retry: 'Tentar de novo',
    back: 'Voltar',
    close: 'Fechar',
    cancel: 'Cancelar',
    continue: 'Continuar',
  },
  states: {
    errorTitle: 'Sem conexão',
    errorBody: 'Não conseguimos carregar agora. Seu progresso está salvo e nada foi perdido.',
    loading: 'Carregando',
  },
  units: {
    xp: '{{value}} XP',
    minutes: '{{count}} min',
  },
} as const;
