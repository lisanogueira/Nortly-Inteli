export type PromptKind = 'autoral' | 'gerado';

export interface EssayPrompt {
  id: string;
  kind: PromptKind;
  title: string;
  text: string;
  focus: string;
  tips: string[];
}

export const rubricTip =
  'A banca dá 10 pontos para gramática, coesão, coerência, estrutura e contextualização, e 30 para argumentação, análise e pensamento crítico: priorize a reflexão.';

export const essayPrompts: EssayPrompt[] = [
  {
    id: 'um-nao-que-mudou-tudo',
    kind: 'autoral',
    title: 'Um "não" que mudou tudo',
    text: 'Aqui no Inteli, acreditamos que os tropeços dizem tanto sobre uma pessoa quanto as conquistas, porque é neles que aprendemos a recalcular a rota.\n\nConvidamos você a contar sobre um momento em que ouviu um "não", falhou ou viu um plano importante dar errado. Descreva a situação e o que estava em jogo para você.\n\nO que você fez depois desse "não"? Que conhecimento ou atitude nova você precisou buscar para seguir em frente? De que forma essa experiência mudou as suas escolhas, e como a tecnologia e o Inteli entram no caminho que você decidiu construir a partir dela?',
    focus: 'Resiliência e ação diante do fracasso',
    tips: [
      'Comece na cena do "não". O centro do texto é a sua reação, não o fracasso em si.',
      'Responda a todas as perguntas do enunciado, na ordem, ligando cada parte à seguinte.',
      rubricTip,
    ],
  },
  {
    id: 'um-problema-que-era-meu',
    kind: 'autoral',
    title: 'Um problema que virou seu',
    text: 'Aqui no Inteli, acreditamos que a transformação começa quando alguém decide que um problema também é seu, mesmo sem ninguém pedir.\n\nCompartilhe uma situação da sua escola, da sua família ou da sua comunidade em que você percebeu um problema que incomodava outras pessoas e resolveu agir.\n\nComo você entendeu a origem desse problema? Quem você envolveu e qual foi o seu papel no grupo? O que aprendeu sobre si ao tentar resolvê-lo, e como a tecnologia e a formação no Inteli podem ampliar o impacto do que você começou?',
    focus: 'Protagonismo e impacto coletivo',
    tips: [
      'Deixe claro o que foi ação sua e o que foi do grupo.',
      'Um número, um nome ou uma cena concreta convence mais que adjetivos.',
      rubricTip,
    ],
  },
  {
    id: 'aprender-fazendo',
    kind: 'autoral',
    title: 'Aprender fazendo',
    text: 'Aqui no Inteli, acreditamos que se aprende de verdade quando existe um problema real pedindo solução, e não apenas uma matéria para decorar.\n\nConte sobre algo que você aprendeu fora da sala de aula porque precisava construir, consertar ou resolver alguma coisa. Pode ser um projeto, um trabalho, um hobby ou uma necessidade da sua casa.\n\nComo foi esse processo, com os erros e as dúvidas do caminho? O que ele revela sobre a forma como você aprende? Por que um modelo de ensino baseado em projetos, em equipe e com parceiros reais, combina com a sua trajetória?',
    focus: 'Autonomia e aprendizado por projetos',
    tips: [
      'Mostre os erros do caminho, e não só o resultado.',
      'Ligue o seu jeito de aprender ao modelo de projetos do Inteli com fatos, sem elogios vazios.',
      rubricTip,
    ],
  },
  {
    id: 'quem-veio-antes',
    kind: 'autoral',
    title: 'Quem veio antes de mim',
    text: 'Aqui no Inteli, acreditamos que conhecer as próprias raízes ajuda a entender para onde queremos ir.\n\nFale de uma pessoa, de um lugar ou de uma origem que ajudou a formar quem você é hoje. Escolha uma lembrança concreta que mostre essa influência.\n\nQue valores ou responsabilidades você carrega por causa dessa história? Como eles aparecem nas escolhas que você faz hoje? E de que maneira a tecnologia e o Inteli podem ajudar você a devolver algo para as pessoas e os lugares de onde veio?',
    focus: 'Autoconhecimento e valores',
    tips: [
      'A pessoa ou o lugar inspiram o texto, mas o protagonista é você.',
      'Use uma lembrança específica: uma fala, um gesto, um objeto.',
      rubricTip,
    ],
  },
  {
    id: 'trabalho-em-grupo',
    kind: 'autoral',
    title: 'Quando o grupo discordou',
    text: 'Aqui no Inteli, acreditamos que nenhuma transformação relevante acontece sozinha, e que saber discordar com respeito é parte de construir junto.\n\nConte sobre uma experiência em grupo, na escola, no esporte, no trabalho ou em um projeto, em que houve um conflito ou uma divergência importante.\n\nComo o grupo chegou a uma decisão e qual foi o seu papel nisso? Que perspectiva diferente da sua você precisou considerar? O que essa experiência ensinou sobre colaborar com pessoas diferentes, e como isso se conecta à forma de trabalhar em equipe que você espera encontrar no Inteli?',
    focus: 'Colaboração, escuta e liderança',
    tips: [
      'Mostre que você ouviu outras perspectivas, e não só que tinha razão.',
      'Liderança aqui é fazer o grupo avançar, não ganhar a discussão.',
      rubricTip,
    ],
  },
  {
    id: 'por-que-inteli',
    kind: 'autoral',
    title: 'O meu próximo passo',
    text: 'Aqui no Inteli, acreditamos que cada estudante chega com uma história que pode transformar a experiência de todos à sua volta.\n\nOlhando para a sua trajetória, conte o que torna você único e qual realização deixa você mais orgulhoso até aqui.\n\nComo essa história e as suas aspirações se conectam com a tecnologia? O que você pretende construir com outras pessoas nos próximos anos? Por que o Inteli é o lugar certo para essa etapa, e o que a comunidade do Inteli ganha com a sua presença?',
    focus: 'Identidade e fit cultural',
    tips: [
      'Sustente o que torna você único com fatos, e não com qualidades declaradas.',
      'Cite algo específico do Inteli que você pesquisou e ligue à sua história.',
      rubricTip,
    ],
  },
];

export function findAuthoredPrompt(id: string): EssayPrompt | undefined {
  return essayPrompts.find((prompt) => prompt.id === id);
}
