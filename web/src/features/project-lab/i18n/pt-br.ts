export const projectLabPtBr = {
  kicker: 'Eixo Projeto',
  title: 'Project Lab',
  lead: 'Treine a dinâmica em grupo do Inteli com desafios autorais, papéis e tempo marcado. No fim, você se avalia pelas três competências que a banca observa.',
  back: 'Voltar ao Project Lab',
  rubric: {
    title: 'O que a banca observa',
    short: 'Como funciona a dinâmica',
    body: 'No Eixo Projeto, a dinâmica vale 100 pontos: colaboração 40, comunicação 30 e pensamento crítico 30. Ninguém é avaliado pela ideia vencedora, e sim por como contribui para o grupo chegar lá.',
    howTo:
      'Junte de 3 a 6 pessoas (colegas, amigos ou a família), escolham um desafio e sigam o roteiro de 30 minutos. Cada pessoa assume um papel. Se treinar sozinho, faça as quatro fases em voz alta e grave o áudio.',
  },
  competencies: {
    colaboracao: 'Colaboração',
    comunicacao: 'Comunicação',
    'pensamento-critico': 'Pensamento crítico',
  },
  challenges: {
    title: 'Escolha um desafio',
  },
  history: {
    title: 'Suas dinâmicas',
    empty: 'Você ainda não registrou nenhuma dinâmica.',
    total: '{{total}} de 100',
  },
  brief: {
    context: 'Contexto',
    task: 'Missão do grupo',
    constraints: 'Restrições',
    deliverable: 'O que entregar no fim',
  },
  roles: {
    title: 'Escolha o seu papel',
    lead: 'Combinem os papéis antes de começar. Troque de papel a cada treino. Sem grupo, escolha treinar sozinho(a).',
    items: {
      facilitador: {
        name: 'Facilitador',
        body: 'Organiza a conversa, garante que todos falem e puxa o grupo para a decisão.',
      },
      'guardiao-do-tempo': {
        name: 'Guardião do tempo',
        body: 'Avisa quando cada fase está acabando e corta discussões que já se repetem.',
      },
      relator: {
        name: 'Relator',
        body: 'Anota as ideias e as decisões e apresenta a proposta final em nome do grupo.',
      },
      questionador: {
        name: 'Questionador',
        body: 'Testa as ideias com perguntas, aponta riscos e pede critérios para cada escolha.',
      },
      solo: {
        name: 'Vou treinar sozinho(a)',
        body: 'Sem grupo agora? Siga as fases em voz alta, grave no celular e passe por todos os papéis.',
      },
    },
  },
  phases: {
    title: 'Roteiro da dinâmica',
    step: 'Fase {{number}} de {{total}}',
    minutes: '{{minutes}} min',
    start: 'Iniciar cronômetro',
    pause: 'Pausar',
    resume: 'Retomar',
    next: 'Próxima fase',
    finish: 'Encerrar e me avaliar',
    timeUp: 'Tempo esgotado. Fechem a fase e sigam para a próxima.',
    soloTip:
      'Treino sozinho(a): fale em voz alta como se o grupo estivesse ouvindo e grave o áudio. No fim, ouça a gravação antes de se avaliar.',
    items: {
      entender: {
        name: 'Entender o problema',
        body: 'Leiam o contexto juntos e digam, com as próprias palavras, qual é o problema e para quem.',
        watch:
          'A banca percebe quem escuta antes de propor e quem faz perguntas que esclarecem o problema.',
      },
      ideias: {
        name: 'Gerar ideias',
        body: 'Cada pessoa traz pelo menos uma ideia. Nada de descartar ainda: construam em cima das ideias dos outros.',
        watch:
          'Conta mais retomar e melhorar a ideia de um colega do que repetir a sua em voz mais alta.',
      },
      decidir: {
        name: 'Decidir com critérios',
        body: 'Escolham dois ou três critérios (custo, impacto, prazo) e usem para comparar as ideias e decidir.',
        watch:
          'Mostre pensamento crítico: justifique com critérios, aponte riscos e ajude o grupo a sair do impasse.',
      },
      apresentar: {
        name: 'Apresentar a proposta',
        body: 'O relator apresenta a solução, como medir o resultado e o primeiro passo. Os outros completam em poucas frases.',
        watch:
          'Comunicação clara e dentro do tempo. Quem não apresenta também aparece ao apoiar a fala do grupo.',
      },
    },
  },
  assessment: {
    title: 'Autoavaliação',
    lead: 'Para cada frase, marque o quanto ela descreve o que você fez nesta dinâmica.',
    scale: {
      '0': 'Não fiz',
      '1': 'Pouco',
      '2': 'Em parte',
      '3': 'Fiz bem',
    },
    reflection: 'O que você faria diferente na próxima vez?',
    reflectionPlaceholder: 'Ex.: falei logo no início e não dei espaço para quem estava calado.',
    save: 'Ver meu resultado',
    incomplete: 'Marque uma opção em todas as frases para ver o resultado.',
    disclaimer:
      'Esta é uma autoavaliação na escala da rubrica do Eixo Projeto. Ela não é a nota oficial: serve para você enxergar o que treinar.',
  },
  result: {
    title: 'Seu resultado',
    total: '{{total}} de 100',
    points: '{{points}} de {{max}}',
    focus: 'Foque no próximo treino',
    again: 'Treinar outro desafio',
  },
  errors: {
    title: 'Não deu para carregar o Project Lab',
    body: 'Confira a sua conexão e tente de novo.',
    retry: 'Tentar de novo',
    notFound: 'Desafio não encontrado',
    save: 'Não deu para salvar a autoavaliação. Tente de novo.',
  },
} as const;
