export const portfolioPtBr = {
  kicker: 'Eixo Perfil',
  title: 'Atividades extracurriculares',
  lead: 'Organize até 3 atividades para o Eixo Perfil. Elas valem até 20 pontos e precisam ter comprovante.',
  guide: {
    title: 'O que deixa uma atividade forte',
    items: [
      'Diga o seu papel, não só o nome do projeto. "Organizei", "criei", "treinei" contam mais que "participei".',
      'Mostre um resultado com número: pessoas atendidas, horas, dinheiro arrecadado, colocação.',
      'Escolha atividades do período pedido no edital e separe o comprovante de cada uma.',
      'Vale atividade fora da escola: trabalho, cuidar de alguém da família, esporte, arte, voluntariado, curso, olimpíada.',
    ],
    count: '{{ready}} de {{max}} atividades prontas',
  },
  card: {
    untitled: 'Atividade {{number}}',
    ready: 'Pronta',
    draft: 'Rascunho',
    remove: 'Remover atividade',
  },
  fields: {
    title: {
      label: 'Nome da atividade',
      hint: 'Como você chamaria em uma frase.',
      placeholder: 'Ex.: Aulas de reforço de matemática na ONG do bairro',
    },
    period: {
      label: 'Período',
      hint: 'Mês e ano de início e de fim.',
      placeholder: 'Ex.: mar/2025 a nov/2025',
    },
    role: {
      label: 'Seu papel',
      hint: 'O que você era ali.',
      placeholder: 'Ex.: Monitora voluntária',
    },
    proof: {
      label: 'Comprovante',
      hint: 'Que documento prova a atividade.',
      placeholder: 'Ex.: Declaração assinada pela coordenadora da ONG',
    },
    did: {
      label: 'O que você fez',
      hint: 'Duas ou três frases em primeira pessoa, com verbos de ação.',
      placeholder:
        'Ex.: Preparei listas de exercícios e dei aulas aos sábados para 12 alunos do 9º ano.',
    },
    result: {
      label: 'Resultado',
      hint: 'O que mudou por causa do seu trabalho, com um número.',
      placeholder: 'Ex.: 9 dos 12 alunos passaram de ano sem recuperação.',
    },
  },
  checks: {
    complete: 'Todos os campos preenchidos',
    number: 'O resultado tem um número',
    period: 'O período cai entre 2024 e 2026, como pede o edital 2027',
    proof: 'Você já sabe qual é o comprovante',
  },
  addFirst: 'Adicionar a primeira atividade',
  add: 'Adicionar outra atividade',
  full: 'Você já tem 3 atividades, o máximo do edital. Remova uma para trocar.',
  storage:
    'As atividades ficam salvas só neste navegador. Não é a avaliação oficial: confira no edital como enviar e comprovar.',
} as const;
