export const statesPtBr = {
  notFound: {
    kicker: 'Quando algo foge do caminho',
    pageTitle: 'Fora do caminho',
    title: 'Página não encontrada',
    description: 'O endereço não existe ou foi movido. Seu progresso está salvo.',
    action: 'Voltar à trilha',
  },
  unexpected: {
    title: 'Algo não abriu direito',
    description: 'Recarregue a página para continuar. Seu progresso está salvo.',
    action: 'Recarregar',
  },
  offline: {
    title: 'Sem conexão',
    description:
      'Não conseguimos falar com o servidor. Confira a sua internet e tente de novo. O que já estava salvo continua salvo.',
    action: 'Tentar de novo',
  },
  sessionExpired: {
    title: 'Sua sessão expirou',
    description: 'Por segurança, você precisa entrar de novo. Seu progresso continua aí.',
    action: 'Entrar de novo',
  },
  accountBlocked: {
    suspendedTitle: 'Conta suspensa',
    suspendedUntil:
      'Sua conta está suspensa até {{date}}. Depois dessa data o acesso volta sozinho.',
    suspended: 'Sua conta está suspensa por um tempo. Depois do prazo o acesso volta sozinho.',
    bannedTitle: 'Conta banida',
    banned: 'Sua conta foi banida por violar as regras da comunidade.',
  },
} as const;
