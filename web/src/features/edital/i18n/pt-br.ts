export const editalPtBr = {
  kicker: 'Processo seletivo',
  title: 'Documentos e prazos',
  lead: 'Tudo o que você precisa ter em mãos em cada etapa, e o calendário do edital para se planejar.',
  timeline: {
    title: 'Linha do tempo do edital',
    note: 'Datas do edital 2027, como referência. O edital do próximo ciclo ainda não saiu; confira sempre o site oficial do Inteli antes de se planejar.',
    estimateTitle: 'Previsão para o próximo ciclo',
    estimateNote:
      'A seleção de 2027 já terminou. Estas datas repetem o calendário dele um ano depois, só como previsão. Quando o novo edital sair, confira as datas reais no site oficial do Inteli.',
    now: 'Agora',
    steps: {
      inscricoes: {
        title: 'Inscrições',
        body: 'No site do processo seletivo, com taxa de R$ 300.',
      },
      isencao: {
        title: 'Inscrição com pedido de isenção',
        body: 'Prazo menor: o pedido de isenção e a declaração do Anexo I vão até esta data.',
      },
      prova: {
        title: 'Eixo Prova',
        body: 'Prova adaptativa de 120 minutos, online ou presencial, no dia e formato agendados na inscrição.',
      },
      resultadoProva: {
        title: 'Resultado do Eixo Prova',
        body: 'Lista de aprovados e convocação para os Eixos Perfil e Projeto.',
      },
      perfil: {
        title: 'Eixo Perfil',
        body: 'Duas redações, até três atividades extracurriculares e o Mapa de Sintonia, em uma semana.',
      },
      projeto: {
        title: 'Eixo Projeto',
        body: 'Dinâmica em grupo avaliando colaboração, comunicação e pensamento crítico.',
      },
      primeiraChamada: {
        title: 'Resultado, 1ª chamada',
        body: 'Aprovados no processo seletivo e no Programa de Bolsas.',
      },
      matricula: {
        title: 'Matrículas',
        body: 'Três chamadas, cada uma com o seu prazo curto para matrícula.',
      },
    },
  },
  checklist: {
    count: '{{done}} de {{total}}',
    title: 'Checklist de documentos',
    progress: '{{done}} de {{total}} itens prontos',
    disclaimer:
      'O checklist fica salvo só neste navegador. Ele resume o edital 2027 e não substitui a leitura do edital oficial.',
    groups: {
      inscricao: 'Inscrição',
      bolsa: 'Programa de Bolsas e isenção',
      prova: 'Eixo Prova',
      perfil: 'Eixo Perfil',
      projeto: 'Eixo Projeto',
      matricula: 'Matrícula',
    },
    items: {
      inscricao: {
        cpfProprio: 'CPF próprio (inscrição com CPF de responsável é anulada)',
        email: 'E-mail que você acompanha, porque todos os resultados chegam por ele',
        taxa: 'Taxa de inscrição de R$ 300 paga dentro do prazo',
        opcoesCurso: 'Escolha da 1ª, 2ª e 3ª opção de curso',
        formatoProva: 'Dia e formato da prova (online ou presencial) escolhidos na inscrição',
      },
      bolsa: {
        pedidoBolsa: 'Pedido de bolsa marcado na aba Dados Pessoais da inscrição',
        declaracaoIsencao: 'Declaração para isenção da taxa (Anexo I) preenchida e assinada',
        documentosBolsa: 'Documentos socioeconômicos do Programa de Bolsas enviados na inscrição',
        indicacoes: 'Indicações para o Formulário de Recomendação feitas na inscrição',
      },
      prova: {
        agenda: 'Data e horário da prova anotados',
        ambiente: 'Se for online: computador, internet estável e lugar silencioso testados',
        conteudo: 'Conteúdo programático do Anexo II revisado nas trilhas do Eixo Prova',
      },
      perfil: {
        redacao1: 'Redação 1 (450 a 600 palavras) escrita e revisada no Writing Lab',
        redacao2: 'Redação 2 (450 a 600 palavras) escrita e revisada no Writing Lab',
        extracurriculares: 'Até 3 atividades extracurriculares de 2024 a 2026 escolhidas',
        comprovantes: 'Comprovantes das atividades (certificados, medalhas, declarações)',
        mapa: 'Mapa de Sintonia respondido (obrigatório, sem pontuação)',
      },
      projeto: {
        agendaDinamica: 'Horário da dinâmica em grupo confirmado',
        conflitoHorario:
          'Se houver prova escolar no mesmo horário: declaração da escola enviada em até 2 dias úteis',
        atendimento: 'Se precisar de atendimento especializado: laudo anexado no prazo',
      },
      matricula: {
        requerimento: 'Requerimento de matrícula preenchido na plataforma Adalove',
        certificado: 'Certificado de conclusão do ensino médio emitido antes da matrícula',
        equivalencia:
          'Se estudou no exterior: declaração de equivalência da Secretaria de Educação',
        taxaMatricula: 'Taxa de matrícula de R$ 2.490 paga',
        contrato: 'Contrato assinado (e pelo responsável legal, se você tiver menos de 18 anos)',
        financiamento:
          'Se quiser o Financiamento Estudantil: e-mail para admissoes@inteli.edu.br durante a matrícula',
      },
    },
  },
} as const;
