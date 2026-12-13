import type { SeedTask } from './seed-content-types';
import { q, task } from './seed-inteli-helpers';

export const autoconhecimentoTasks: SeedTask[] = [
  task({
    id: 'quem-sou-eu',
    title: 'Quem sou eu?',
    topic: 'Autoconhecimento',
    xp: 30,
    reading: [
      'A redação do Inteli não pede o currículo em texto corrido. Ela pede a pessoa por trás das conquistas: o que você viveu, o que fez com isso e o que aprendeu.',
      'Antes de escrever, liste momentos em que algo deu errado e você agiu: uma reprovação, um "não", um problema da sua escola ou da sua família. Essas cenas viram a matéria-prima da redação.',
    ],
    questions: [
      q(
        'Qual material rende a redação mais forte?',
        [
          'Uma lista de todos os cursos que você fez',
          'Uma cena concreta em que você enfrentou um problema e agiu',
          'Uma definição de tecnologia tirada da internet',
          'Elogios genéricos ao Inteli',
        ],
        1,
        'Cenas concretas mostram quem você é. Listas e elogios dizem pouco sobre você.',
      ),
      q(
        'Você reprovou numa olimpíada quatro vezes seguidas. Como usar isso na redação?',
        [
          'Esconder, porque fracasso tira pontos',
          'Citar só no final, de passagem',
          'Mostrar o que o fracasso te levou a fazer e o que mudou em você',
          'Culpar a prova pelo resultado',
        ],
        2,
        'Redações aprovadas usam o fracasso como virada: o que importa é a ação que veio depois.',
      ),
      q(
        'Por que mapear o que te move antes de escrever?',
        [
          'Para usar mais palavras difíceis',
          'Para o texto ter um fio condutor coerente do começo ao fim',
          'Porque a banca pede um mapa anexo',
          'Para copiar a estrutura de outra redação',
        ],
        1,
        'Saber o seu porquê dá unidade ao texto e ajuda na nota de coesão e coerência.',
      ),
    ],
  }),
  task({
    id: 'mapa-de-historias',
    title: 'Mapa de histórias',
    topic: 'Autoconhecimento',
    xp: 35,
    mentored: true,
    reading: [
      'Monte um mapa com três colunas: o que aconteceu (fato), o que você fez (ação) e o que mudou (aprendizado). Escolha a linha com a ação mais sua e o aprendizado mais claro.',
      'O Mapa de Sintonia do edital é obrigatório, mas não vale nota. Use-o como exercício de autoconhecimento antes da redação.',
    ],
    questions: [
      q(
        'Qual linha do mapa de histórias é a melhor candidata a virar redação?',
        [
          'Fato marcante, mas sem ação sua',
          'Fato pequeno, ação sua e aprendizado claro',
          'Fato de outra pessoa da família',
          'Uma conquista sem contexto',
        ],
        1,
        'A banca avalia você. A história precisa ter a sua ação no centro.',
      ),
      q(
        'O Mapa de Sintonia, no processo de 2027:',
        [
          'vale 20 pontos',
          'é opcional',
          'é obrigatório, mas não vale pontos',
          'substitui uma das redações',
        ],
        2,
        'Pelo edital 2027, ele é obrigatório, não pontua e libera o agendamento do Eixo Projeto.',
      ),
      q(
        'Qual frase mostra aprendizado, e não só um fato?',
        [
          'Fui presidente do grêmio em 2025.',
          'Participei de um hackathon.',
          'Percebi que o meu "não" era o "não" de muitos e comecei a agir por eles.',
          'Gosto muito de tecnologia.',
        ],
        2,
        'Ela mostra a mudança de olhar que levou à ação.',
      ),
    ],
  }),
];

export const fitCulturalTasks: SeedTask[] = [
  task({
    id: 'jeito-inteli',
    title: 'O jeito Inteli de aprender',
    topic: 'Fit cultural',
    xp: 35,
    reading: [
      'O Inteli ensina por projetos (PBL): os alunos resolvem desafios reais de empresas parceiras, em grupo, e mobilizam teoria para entregar. Tecnologia, negócios e liderança andam juntos.',
      'Fit cultural não é elogiar a faculdade. É mostrar, com fatos da sua história, que você já age do jeito que o Inteli valoriza: resolve problemas, colabora e aprende fazendo.',
    ],
    questions: [
      q(
        'O que significa PBL no contexto do Inteli?',
        [
          'Provas bimestrais longas',
          'Aprendizagem baseada em projetos',
          'Programa de bolsas para líderes',
          'Plataforma de aulas gravadas',
        ],
        1,
        'Project-Based Learning: os projetos são o eixo que integra os conteúdos.',
      ),
      q(
        'Qual trecho mostra fit cultural de forma mais convincente?',
        [
          'O Inteli é a melhor faculdade de tecnologia do Brasil.',
          'Sempre sonhei em estudar numa faculdade inovadora.',
          'Juntei três amigos e criamos um site que hoje ajuda estudantes a achar olimpíadas, e quero levar projetos assim mais longe no Inteli.',
          'Gosto de tecnologia desde criança.',
        ],
        2,
        'Um fato que já mostra o comportamento valorizado vale mais que adjetivos.',
      ),
      q(
        'Onde pesquisar para entender missão, visão e valores do Inteli?',
        [
          'Só em fóruns de vestibular',
          'No site oficial, no documentário e nas redes do Inteli',
          'Em redações de outros candidatos',
          'Em sites de ranking',
        ],
        1,
        'Fontes oficiais evitam respostas genéricas e erros sobre a instituição.',
      ),
    ],
  }),
  task({
    id: 'conectando-trajetoria',
    title: 'Conectando a sua trajetória',
    topic: 'Fit cultural',
    xp: 40,
    reading: [
      'Nas redações aprovadas, a conexão com o Inteli vem no fim e é específica: um clube, um projeto, o modelo PBL, a Central Estudantil. Nunca é "quero estudar numa faculdade inovadora".',
      'A pergunta-guia é: o que você já faz que vai crescer no Inteli, e o que o Inteli ganha com você?',
    ],
    questions: [
      q(
        'Em geral, onde a conexão com o Inteli aparece nas redações aprovadas?',
        [
          'Na primeira frase',
          'No fechamento, depois da história',
          'Em todos os parágrafos',
          'Em uma lista de motivos',
        ],
        1,
        'A história vem primeiro. O fechamento explica por que o próximo passo dela é o Inteli.',
      ),
      q(
        'Qual fechamento é mais forte?',
        [
          'Por isso, quero muito passar.',
          'O Inteli é perfeito para mim.',
          'Entre teoria e prática, eu escolho os dois: eu escolho o Inteli.',
          'Espero que gostem da minha redação.',
        ],
        2,
        'Ele retoma a ideia do texto e liga ao modelo do Inteli em uma frase memorável.',
      ),
      q(
        'O que evitar ao falar do Inteli?',
        [
          'Citar um clube que te interessou',
          'Citar o modelo de projetos',
          'Fazer elogios genéricos sem relação com a sua história',
          'Explicar o que você quer construir',
        ],
        2,
        'Elogio genérico serve para qualquer candidato e não mostra fit.',
      ),
    ],
  }),
];
