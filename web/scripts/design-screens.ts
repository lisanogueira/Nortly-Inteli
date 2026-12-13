export interface DesignScreen {
  name: string;
  path: string;
  authenticated: boolean;
}

export const designScreens: DesignScreen[] = [
  { name: 'entrar', path: '/entrar', authenticated: false },
  { name: 'cadastro-e-onboarding', path: '/onboarding', authenticated: false },
  { name: 'trilha', path: '/', authenticated: true },
  { name: 'etapa-e-materiais', path: '/etapas/servidores-e-apis', authenticated: true },
  { name: 'tarefa', path: '/tarefas/pratica-rapida', authenticated: true },
  { name: 'timer', path: '/timer', authenticated: true },
  { name: 'trilha-concluida', path: '/trilha/concluida', authenticated: true },
  { name: 'ranking', path: '/ranking', authenticated: true },
  { name: 'progresso', path: '/progresso', authenticated: true },
  { name: 'album', path: '/album', authenticated: true },
  { name: 'comunidade', path: '/comunidade', authenticated: true },
  { name: 'conversa-e-denuncia', path: '/comunidade/servidor-ou-api', authenticated: true },
  { name: 'perfil-de-outra-pessoa', path: '/pessoas/carla', authenticated: true },
  { name: 'salas', path: '/comunidade?aba=salas', authenticated: true },
  { name: 'dentro-da-sala', path: '/salas/sala-cloud', authenticated: true },
  { name: 'trilha-de-mentor', path: '/mentoria/trilha', authenticated: true },
  { name: 'verificacao-de-mentor', path: '/perfil/mentoria', authenticated: true },
  { name: 'ia', path: '/ia', authenticated: true },
  { name: 'envio-de-curriculo', path: '/ia/curriculo', authenticated: true },
  { name: 'curriculo-resultado', path: '/ia/curriculo/resultado', authenticated: true },
  { name: 'entrevista', path: '/ia/entrevista', authenticated: true },
  { name: 'perfil', path: '/perfil', authenticated: true },
  { name: 'privacidade-e-dados', path: '/perfil/privacidade', authenticated: true },
  { name: 'notificacoes', path: '/perfil/notificacoes', authenticated: true },
  { name: 'plano', path: '/plano', authenticated: true },
  { name: 'pagamento', path: '/plano/pagamento', authenticated: true },
  { name: 'estados-gerais', path: '/pagina-que-nao-existe', authenticated: true },
];
