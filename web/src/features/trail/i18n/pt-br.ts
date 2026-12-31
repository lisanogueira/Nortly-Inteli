import { completedPtBr } from './completed-pt-br';
import { stageDetailsPtBr } from './stage-pt-br';
import { switchPtBr } from './switch-pt-br';

export const trailPtBr = {
  stageDetails: stageDetailsPtBr,
  completed: completedPtBr,
  switch: switchPtBr,
  title: 'Sua trilha',
  stage: {
    kicker: '{{career}} · Etapa {{index}} de {{total}}',
    tasks: '{{done}} de {{total}} tarefas',
    progressLabel: 'Progresso na etapa',
    details: 'Ver detalhes da etapa',
    switchTrail: 'Trocar de trilha',
    label: 'Etapa atual',
  },
  path: {
    label: 'Trilha',
    title: 'Seu caminho',
    regionLabel: 'Caminho da etapa, role para o lado para ver mais',
    done_zero: '{{count}} tarefas feitas',
    done_one: '{{count}} tarefa feita',
    done_other: '{{count}} tarefas feitas',
    left: '{{count}} pela frente',
    previous: 'Ver tarefas anteriores',
    next: 'Ver próximas tarefas',
    start: 'Começar {{title}}',
    finished: 'Ver conclusão da trilha',
    nextStep: 'Próximo passo',
    nextStage: 'Etapa {{index}}',
    nextStageOpens: 'Abre ao fechar a Etapa {{previous}}',
    nextStageXp: '+{{xp}} XP ao concluir',
    nextStageLabel: 'Etapa {{index}}, bloqueada',
    futureStage: 'Etapa {{index}}',
    futureStageLabel: 'Etapa {{index}}, bloqueada',
    finish: 'Fim da trilha',
    finishLabel: 'Fim da trilha, troféu ao concluir todas as etapas',
  },
  node: {
    xp: '+{{xp}} XP',
    currentMeta: '{{minutes}} min · +{{xp}} XP',
    retry: 'refazer quiz',
    locked: '{{title}}, bloqueada. Libera ao concluir a anterior.',
    done: '{{title}}, concluída. Revisar.',
    current: '{{title}}, próxima tarefa. Começar.',
  },
  empty: {
    title: 'Etapa ainda em revisão',
    body: 'Um fundador está revisando as tarefas e os quizzes desta etapa de {{career}}. Quando estiver tudo certo, ela libera aqui.',
  },
  error: {
    title: 'Sem conexão',
    body: 'Não conseguimos carregar a trilha. Seu progresso está salvo e nada foi perdido.',
    retry: 'Tentar de novo',
  },
} as const;
