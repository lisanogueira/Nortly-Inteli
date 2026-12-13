export interface PromptTheme {
  title: string;
  focus: string;
  framing: string;
  invitation: string;
  reaction: string;
  tips: [string, string];
}

export interface CulturalAnchor {
  titleSuffix: string;
  text: string;
}

export const promptThemes: PromptTheme[] = [
  {
    title: 'O problema que não me deixou em paz',
    focus: 'Curiosidade e resolução de problemas',
    framing:
      'Aqui no Inteli, acreditamos que as boas perguntas nascem de problemas que não conseguimos ignorar.',
    invitation:
      'Conte sobre um problema, grande ou pequeno, que ficou na sua cabeça até você tentar entendê-lo ou resolvê-lo.',
    reaction: 'Que caminhos você testou e o que precisou aprender para avançar?',
    tips: [
      'Explique o problema com detalhes concretos antes de falar da solução.',
      'Mostre o raciocínio: hipóteses, tentativas e o que deu errado.',
    ],
  },
  {
    title: 'A vez em que mudei de ideia',
    focus: 'Pensamento crítico e abertura',
    framing:
      'Aqui no Inteli, acreditamos que mudar de opinião diante de bons argumentos é sinal de maturidade, e não de fraqueza.',
    invitation:
      'Compartilhe uma situação em que algo que você tinha como certo foi colocado em dúvida por uma pessoa, um dado ou uma experiência.',
    reaction: 'Como você lidou com o desconforto de rever a sua posição?',
    tips: [
      'Apresente com honestidade o que você pensava antes.',
      'Deixe claro qual evidência ou argumento fez você reconsiderar.',
    ],
  },
  {
    title: 'Responsável por algo maior que eu',
    focus: 'Responsabilidade e liderança',
    framing:
      'Aqui no Inteli, acreditamos que a liderança aparece quando assumimos responsabilidades antes de nos sentirmos prontos.',
    invitation:
      'Fale de um momento em que você ficou responsável por algo ou por alguém e percebeu que outras pessoas dependiam das suas decisões.',
    reaction: 'Que decisões difíceis você tomou e como lidou com as consequências?',
    tips: [
      'Mostre o peso da responsabilidade com uma cena específica.',
      'Liderança não é mandar: mostre como você envolveu as outras pessoas.',
    ],
  },
  {
    title: 'O que eu construí do zero',
    focus: 'Iniciativa e criação',
    framing:
      'Aqui no Inteli, acreditamos que criar algo do zero ensina mais do que qualquer resposta pronta.',
    invitation:
      'Conte sobre algo que você criou, organizou ou tirou do papel: um projeto, um grupo, um evento, um negócio ou uma ferramenta.',
    reaction: 'Quais obstáculos apareceram e o que você aprendeu ao enfrentá-los?',
    tips: [
      'Diga o que existia antes e o que passou a existir por causa de você.',
      'Resultados com números ou pessoas impactadas valem mais que adjetivos.',
    ],
  },
  {
    title: 'Uma realidade que eu não via',
    focus: 'Empatia e consciência social',
    framing:
      'Aqui no Inteli, acreditamos que a tecnologia só transforma de verdade quando enxergamos as pessoas por trás dos problemas.',
    invitation:
      'Compartilhe uma experiência que fez você perceber uma realidade diferente da sua, de alguém próximo ou de uma comunidade.',
    reaction: 'O que mudou na sua forma de ver o mundo depois disso?',
    tips: [
      'Evite falar pelos outros: conte o que você viu, ouviu e sentiu.',
      'Proponha algo concreto e possível, e não uma solução mágica.',
    ],
  },
  {
    title: 'Aprendi com quem pensa diferente',
    focus: 'Colaboração e diversidade',
    framing:
      'Aqui no Inteli, acreditamos que os melhores projetos surgem quando pessoas diferentes resolvem um problema juntas.',
    invitation:
      'Conte sobre uma experiência em que você trabalhou com alguém muito diferente de você, em ideias, origem ou jeito de trabalhar.',
    reaction: 'Que atritos surgiram e como vocês chegaram a um caminho comum?',
    tips: [
      'Mostre a perspectiva da outra pessoa com respeito.',
      'Deixe claro o que você aprendeu que não aprenderia sozinho.',
    ],
  },
  {
    title: 'Quando a tecnologia entrou na minha história',
    focus: 'Relação com a tecnologia',
    framing:
      'Aqui no Inteli, acreditamos que cada pessoa tem um primeiro encontro com a tecnologia que muda a forma como ela enxerga o que é possível.',
    invitation:
      'Compartilhe o momento em que a tecnologia deixou de ser só algo que você usava e passou a ser algo que você queria entender ou criar.',
    reaction: 'O que despertou essa vontade e o que você fez com ela?',
    tips: [
      'Evite frases genéricas como "sempre gostei de tecnologia": mostre a cena.',
      'Conecte esse momento a algo que você já fez, mesmo que pequeno.',
    ],
  },
  {
    title: 'Tempo e escolhas',
    focus: 'Prioridades e autoconhecimento',
    framing:
      'Aqui no Inteli, acreditamos que as nossas escolhas sobre onde colocar tempo e energia revelam quem somos.',
    invitation:
      'Conte sobre uma escolha difícil em que você precisou abrir mão de algo importante para se dedicar a outra coisa.',
    reaction: 'Como você decidiu e o que essa escolha ensinou sobre as suas prioridades?',
    tips: [
      'Mostre o que estava em jogo dos dois lados da escolha.',
      'Seja honesto sobre dúvidas e arrependimentos, se existirem.',
    ],
  },
];

export const culturalAnchors: CulturalAnchor[] = [
  {
    titleSuffix: 'fora da caverna',
    text: 'Na alegoria da caverna, de Platão, alguém que só conhecia sombras projetadas na parede descobre que o mundo lá fora é bem maior, e mais difícil de encarar.',
  },
  {
    titleSuffix: 'o efeito borboleta',
    text: 'A ideia do efeito borboleta sugere que uma pequena mudança em um sistema pode provocar consequências enormes e imprevisíveis mais adiante.',
  },
  {
    titleSuffix: 'em ombros de gigantes',
    text: 'Isaac Newton costuma ser lembrado por dizer que só enxergou mais longe porque estava apoiado em ombros de gigantes, ou seja, no trabalho de quem veio antes.',
  },
  {
    titleSuffix: 'o erro que ensinou',
    text: 'Muitas descobertas, como a penicilina, surgiram de um experimento que deu "errado" e de alguém curioso o bastante para investigar o porquê.',
  },
  {
    titleSuffix: 'a primeira versão',
    text: 'No mundo do software, é comum dizer que a primeira versão de qualquer coisa vai ter falhas, e que o importante é lançar, ouvir as pessoas e melhorar.',
  },
];

export const closingQuestions: string[] = [
  'Como essa experiência moldou as suas aspirações, e de que forma a tecnologia e o Inteli podem ajudar você a transformar a realidade de outras pessoas a partir dela?',
  'De que maneira essa vivência influenciou as escolhas que você fez depois? Como você imagina usar a tecnologia, junto com outras pessoas, para levar esse aprendizado adiante, e por que o Inteli faz parte desse caminho?',
  'O que essa história revela sobre quem você é e sobre o que você quer construir? Que papel a tecnologia e a formação no Inteli teriam nessa próxima etapa da sua trajetória?',
  'Se você pudesse transformar o que viveu em um projeto concreto para ajudar outras pessoas, como ele seria? De que forma a formação no Inteli contribuiria para torná-lo real?',
];
