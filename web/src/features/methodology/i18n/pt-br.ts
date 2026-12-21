export const methodologyPtBr = {
  kicker: 'Conheça o Inteli',
  title: 'Como o Inteli seleciona',
  lead: 'No Inteli você aprende fazendo projetos reais em grupo. Por isso o vestibular tem três eixos.',
  stepper: {
    label: 'Eixos do processo seletivo',
    step: 'Eixo {{index}}',
  },
  why: 'Por que isso importa no Inteli',
  practice: 'Treine aqui no Nortly',
  previous: 'Eixo anterior',
  next: 'Próximo: {{axis}}',
  finish: 'Começar minha trilha',
  disclaimer: 'Resumo do edital 2027. Confira sempre o edital oficial do Inteli.',
  axes: {
    prova: {
      name: 'Prova',
      title: 'Matemática e lógica',
      summary:
        'Individual, online ou presencial. É a porta de entrada: quem vai bem segue para o Perfil e o Projeto. Treineiros fazem só esta.',
      facts: {
        blocks: '4 blocos: 8, 6, 6 e 4 questões',
        discard: 'Você descarta 1 por bloco e responde 20 de 24',
        adaptive: 'Adaptativa: o próximo bloco se ajusta a você, sem voltar',
        time: 'Até 120 minutos no total',
      },
      scoreTitle: 'Questões que contam em cada bloco',
      scoreValue: '{{points}} questões',
      score: {
        block1: 'Bloco 1',
        block2: 'Bloco 2',
        block3: 'Bloco 3',
        block4: 'Bloco 4',
      },
      why: 'Lógica é a base para programar, modelar um negócio e quebrar um problema grande em partes, o que você faz em todo projeto.',
      practiceLinks: {
        trail: 'Trilha do Eixo Prova',
        simulado: 'Simulado de 4 blocos',
      },
    },
    perfil: {
      name: 'Perfil',
      title: 'Quem você é e o que já fez',
      summary:
        'Para quem passou na Prova. Mostra a sua história e como você pensa, em texto e em atividades fora da escola.',
      facts: {
        essays: '2 redações de 450 a 600 palavras',
        essayScore: 'Cada uma: 10 pts de escrita e 30 de argumentação',
        activities: 'Até 3 atividades extracurriculares comprovadas',
        sintonia: 'Mapa de Sintonia: obrigatório, mas não pontua',
      },
      scoreTitle: 'Como os 100 pontos se dividem',
      scoreValue: '{{points}} pts',
      score: {
        essay1: 'Redação 1',
        essay2: 'Redação 2',
        activities: 'Extracurriculares',
      },
      why: 'No Inteli você trabalha em times e com empresas desde o primeiro módulo. Importa o que te move e o que você já construiu.',
      practiceLinks: {
        writing: 'Laboratório de redação',
        profile: 'Suas atividades no perfil',
      },
    },
    projeto: {
      name: 'Projeto',
      title: 'Resolver um desafio em grupo',
      summary:
        'Dinâmica em grupo depois do Perfil. Você resolve um desafio com outros candidatos enquanto avaliadores observam.',
      facts: {
        group: 'Não é falar mais alto: é ajudar o grupo a chegar lá',
        listen: 'Ouça antes de propor e construa sobre outras ideias',
        question: 'Pergunte o que ajuda a decidir e aponte riscos',
        include: 'Traga para a conversa quem está mais quieto',
      },
      scoreTitle: 'Como os 100 pontos se dividem',
      scoreValue: '{{points}} pts',
      score: {
        collaboration: 'Colaboração',
        communication: 'Comunicação',
        critical: 'Pensamento crítico',
      },
      why: 'É o dia a dia do Inteli em miniatura: todo módulo termina com um projeto entregue em grupo.',
      practiceLinks: {
        lab: 'Laboratório de dinâmica',
      },
    },
  },
} as const;
