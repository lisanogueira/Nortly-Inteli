export const importTemplate = {
  summary: 'Resumo da carreira em 2 ou 3 frases, para quem está decidindo se entra.',
  dayToDay: ['Primeira atividade típica do dia a dia', 'Segunda atividade típica do dia a dia'],
  stages: [
    {
      originId: null,
      title: 'Nome da etapa',
      description: 'O que a pessoa aprende e consegue fazer ao fechar esta etapa.',
      tasks: [
        {
          originId: null,
          title: 'Nome da tarefa',
          topic: 'Tema da tarefa',
          headline: 'Frase curta que resume o que se aprende',
          xp: 40,
          minutes: 10,
          readingMinutes: 5,
          reading: ['Primeiro parágrafo da leitura.', 'Segundo parágrafo da leitura.'],
          mentorId: null,
          questions: [
            {
              prompt: 'Pergunta 1?',
              explanation: 'Por que a alternativa correta está certa.',
              options: [
                { label: 'Alternativa correta', correct: true },
                { label: 'Alternativa errada A', correct: false },
                { label: 'Alternativa errada B', correct: false },
              ],
            },
            {
              prompt: 'Pergunta 2?',
              explanation: 'Por que a alternativa correta está certa.',
              options: [
                { label: 'Alternativa errada A', correct: false },
                { label: 'Alternativa correta', correct: true },
                { label: 'Alternativa errada B', correct: false },
              ],
            },
            {
              prompt: 'Pergunta 3?',
              explanation: 'Por que a alternativa correta está certa.',
              options: [
                { label: 'Alternativa errada A', correct: false },
                { label: 'Alternativa errada B', correct: false },
                { label: 'Alternativa correta', correct: true },
              ],
            },
          ],
        },
      ],
      materials: [
        {
          title: 'Nome do material',
          kind: 'article',
          durationMinutes: 15,
          source: 'Nome do site ou canal',
          price: 'free',
          affiliate: false,
          url: 'https://exemplo.com/material',
          partnerId: null,
        },
      ],
      certifications: [
        {
          name: 'Nome da certificação',
          issuer: 'Quem emite',
          price: 'paid',
          url: 'https://exemplo.com/certificacao',
        },
      ],
      recommendation: null,
    },
  ],
};

export const importTemplateJson = `${JSON.stringify(importTemplate, null, 2)}\n`;
