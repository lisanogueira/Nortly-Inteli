export const authPtBr = {
  demo: 'Preview local · dados simulados',
  login: {
    restricted: 'Área restrita da equipe',
    description:
      'Aqui se revisam mentores, trilhas e denúncias. Toda ação fica registrada com o seu nome.',
    title: 'Entrar no painel',
    lead: 'Use o e-mail Google que um fundador liberou para você.',
    google: 'Continuar com Google',
    demoRole: 'Papel para testar no preview',
    demoNewcomer: 'Nova pessoa (ativa o segundo fator)',
    policy: 'Sem senha própria. O segundo fator é pedido em todo acesso novo.',
    errors: {
      mfa_bloqueado: {
        title: 'Acesso bloqueado após 5 tentativas',
        body: 'Entre com o Google de novo para receber uma sessão nova.',
      },
      acesso_negado: {
        title: 'Este e-mail não está na lista',
        body: 'O painel é só para a equipe. Peça a um fundador para liberar seu e-mail em Auditoria e equipe.',
      },
      convite_invalido: {
        title: 'Convite inválido, vencido ou já usado',
        body: 'O convite pode ter vencido, sido revogado ou já ter sido aceito. Peça a um fundador para enviar um convite novo.',
      },
      convite_email: {
        title: 'Entre com o e-mail do convite',
        body: 'O convite vale só para o e-mail que o recebeu. Abra o link do convite de novo e entre com a conta Google correspondente.',
      },
    },
  },
  invite: {
    title: 'Você foi convidado para a equipe Nortly',
    lead: 'Aceite o convite entrando com a conta Google do e-mail que o recebeu. Um fundador liberou o seu acesso ao painel.',
    steps: {
      google: {
        title: '1. Entre com o Google',
        body: 'Use a conta Google do e-mail convidado. Outra conta não funciona.',
      },
      mfa: {
        title: '2. Ative o segundo fator',
        body: 'No primeiro acesso você liga um app autenticador e guarda os códigos de recuperação.',
      },
      access: {
        title: '3. Comece a trabalhar',
        body: 'O seu papel define o que aparece no painel. Toda ação fica registrada com o seu nome.',
      },
    },
    policy: 'O convite vale uma vez e tem prazo. O link não fica salvo neste navegador.',
    failed: 'Não deu para aceitar o convite agora. Tente de novo em instantes.',
    missing:
      'O link não traz um convite. Abra o link do e-mail de novo ou peça um convite novo a um fundador.',
    toLogin: 'Ir para a entrada',
    previewTokens: 'Preview: convites de teste',
    previewToken: {
      'convite-demo': 'Convite válido',
      'convite-email': 'Convite com e-mail diferente',
      'convite-expirado': 'Convite expirado',
    },
  },
  mfa: {
    demoHint: 'Preview: use o código 123456 ou o código de recuperação preview-recovery.',
    challengeTitle: 'Confirme que é você',
    challengeLead: 'Digite o código de 6 dígitos do seu app autenticador.',
    useRecovery: 'Usar um código de recuperação',
    useApp: 'Usar o app autenticador',
    recoveryCode: 'Código de recuperação',
    recoveryHint: 'Depois de usar um código, você ativa o segundo fator em um app novo.',
    recoveryInvalid: 'Esse código não vale. Confira e tente de novo.',
    recoverySubmit: 'Recuperar acesso',
    enrollTitle: 'Ative o segundo fator',
    enrollLead:
      'Leia o QR code no seu app autenticador e digite o código de 6 dígitos que ele mostrar.',
    qrAlt: 'QR code para o app autenticador',
    manualKey: 'Sem câmera? Digite esta chave no app:',
    loading: 'Gerando o QR code…',
    enrollmentFailed: 'Não deu para iniciar a ativação',
    retry: 'Tentar de novo',
    recoveryTitle: 'Guarde seus códigos de recuperação',
    recoveryLead:
      'Cada código vale uma vez e serve se você perder o app. Eles não aparecem de novo depois desta tela.',
    recoverySaved: 'Guardei os códigos, continuar',
  },
  stepUp: {
    title: 'Confirme com o segundo fator',
    lead: 'Esta ação é crítica. Digite o código atual do app autenticador para continuar.',
    confirm: 'Confirmar',
    cancel: 'Cancelar',
    regenerate: 'Gerar novos códigos de recuperação',
  },
  roles: { founder: 'Fundador(a)', reviewer: 'Revisor(a)' },
  back: 'Voltar',
} as const;
