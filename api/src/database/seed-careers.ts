import type { SeedCareer } from './seed-content-types';

export const seedCareers: SeedCareer[] = [
  {
    id: 'eixo-prova',
    name: 'Eixo Prova',
    published: true,
    summary:
      'Matemática e lógica no estilo do vestibular do Inteli: questões contextualizadas em tecnologia e negócios, com cinco alternativas e resolução comentada. É o eixo que define quem segue para as próximas etapas.',
    dayToDay: [
      'Resolver questões contextualizadas com cinco alternativas',
      'Revisar a resolução comentada de cada erro',
      'Treinar os 16 conteúdos do Anexo II do edital',
    ],
    totalStages: 6,
    stages: [
      {
        id: 'aritmetica-e-logica',
        title: 'Aritmética, proporção e lógica',
        description:
          'Porcentagem, razão, regra de três e raciocínio lógico aplicados a problemas reais.',
      },
      {
        id: 'funcoes-e-modelagem',
        title: 'Funções e modelagem',
        description:
          'Funções afim, quadrática, exponencial e logarítmica para modelar custos, lucros e crescimento.',
      },
      {
        id: 'combinatoria-e-probabilidade',
        title: 'Combinatória, probabilidade e estatística',
        description: 'Contagem, chance de eventos e medidas como média e mediana.',
      },
      {
        id: 'sequencias-conjuntos-e-algebra',
        title: 'Sequências, conjuntos e álgebra',
        description: 'PA, PG, diagramas de Venn e sistemas lineares.',
      },
      {
        id: 'geometria',
        title: 'Geometria plana, espacial e analítica',
        description: 'Áreas, volumes, distâncias e retas no plano cartesiano.',
      },
      {
        id: 'trigonometria-matrizes-e-vetores',
        title: 'Trigonometria, matrizes e vetores',
        description: 'Triângulos, ciclo trigonométrico, matrizes, determinantes e vetores.',
      },
    ],
  },
  {
    id: 'eixo-perfil',
    name: 'Eixo Perfil',
    published: true,
    summary:
      'As duas redações de 450 a 600 palavras e as atividades extracurriculares. Aqui você descobre a sua história, entende o fit com o Inteli e treina o storytelling que a banca avalia.',
    dayToDay: [
      'Escrever e reescrever redações no formato storytelling',
      'Mapear experiências que mostram quem você é',
      'Conectar a sua trajetória ao jeito Inteli de aprender',
    ],
    totalStages: 4,
    stages: [
      {
        id: 'autoconhecimento',
        title: 'Autoconhecimento',
        description: 'Quem sou eu, o que me move e quais histórias só eu posso contar.',
      },
      {
        id: 'fit-cultural',
        title: 'Fit cultural',
        description: 'Missão, valores e o perfil de aluno que o Inteli procura.',
      },
      {
        id: 'storytelling',
        title: 'Storytelling',
        description: 'Gancho, conflito, ação e virada: a estrutura das redações aprovadas.',
      },
      {
        id: 'redacao-e-extracurriculares',
        title: 'Redação e extracurriculares',
        description: 'Rubrica oficial, erros comuns e como apresentar até três atividades.',
      },
    ],
  },
  {
    id: 'eixo-projeto',
    name: 'Eixo Projeto',
    published: true,
    summary:
      'A dinâmica em grupo do processo seletivo. A banca observa colaboração (40 pontos), comunicação (30) e pensamento crítico (30), e não quem fala mais.',
    dayToDay: [
      'Treinar dinâmicas com tempo cronometrado',
      'Praticar escuta, síntese e divisão de tarefas',
      'Defender uma solução em grupo com argumentos',
    ],
    totalStages: 4,
    stages: [
      {
        id: 'comunicacao-em-grupo',
        title: 'Comunicação em grupo',
        description: 'Falar com clareza, ouvir de verdade e apresentar em pouco tempo.',
      },
      {
        id: 'colaboracao',
        title: 'Colaboração',
        description: 'Construir junto, incluir quem está quieto e chegar a um consenso.',
      },
      {
        id: 'lideranca',
        title: 'Liderança',
        description: 'Liderar é fazer o grupo crescer, não aparecer mais que os outros.',
      },
      {
        id: 'pensamento-critico',
        title: 'Pensamento crítico',
        description: 'Priorizar, justificar escolhas e enxergar riscos em cenários abertos.',
      },
    ],
  },
  {
    id: 'simulado-adaptativo',
    name: 'Simulado adaptativo',
    published: false,
    summary:
      'Prova completa no formato do edital: 4 blocos de 8, 6, 6 e 4 questões, descarte de uma por bloco e 120 minutos.',
    dayToDay: ['Fazer a prova inteira no tempo real', 'Ver o mapa de lacunas por conteúdo'],
    totalStages: 4,
    stages: [],
  },
];
