export interface EssayPrompt {
  id: string;
  title: string;
  text: string;
  focus: string;
  tips: string[];
}

export const essayPrompts: EssayPrompt[] = [
  {
    id: 'um-nao-que-mudou-tudo',
    title: 'Um "não" que mudou tudo',
    text: 'Conte sobre uma vez em que você ouviu um "não", reprovou ou falhou em algo importante. O que você fez depois, e como isso mudou a forma como você age hoje?',
    focus: 'Resiliência e ação diante do fracasso',
    tips: [
      'Comece na cena do "não", sem introdução.',
      'O centro do texto é o que você fez depois, não o fracasso em si.',
      'Feche mostrando o que você quer construir a partir disso.',
    ],
  },
  {
    id: 'um-problema-que-era-meu',
    title: 'Um problema que virou seu',
    text: 'Descreva um problema da sua escola, família ou comunidade que você decidiu resolver, mesmo sem ninguém pedir. Qual foi o seu papel, quem você envolveu e o que aprendeu?',
    focus: 'Protagonismo e impacto',
    tips: [
      'Mostre por que esse problema importava para você.',
      'Deixe claro o que foi ação sua e o que foi do grupo.',
      'Um número ou resultado concreto vale mais que adjetivos.',
    ],
  },
  {
    id: 'aprender-fazendo',
    title: 'Aprender fazendo',
    text: 'Conte sobre algo que você aprendeu sozinho ou fora da sala de aula porque precisava construir ou resolver alguma coisa. Como foi o processo, e o que ele diz sobre como você aprende?',
    focus: 'Autonomia e afinidade com o aprendizado por projetos',
    tips: [
      'Mostre os erros do caminho, não só o resultado.',
      'Conecte o seu jeito de aprender ao modelo de projetos do Inteli.',
      'Evite frases genéricas como "sempre gostei de tecnologia".',
    ],
  },
  {
    id: 'quem-veio-antes',
    title: 'Quem veio antes de mim',
    text: 'Fale de uma pessoa ou de uma origem que moldou quem você é. Que valores ou responsabilidades você carrega por causa disso, e como eles aparecem nas suas escolhas?',
    focus: 'Autoconhecimento e valores',
    tips: [
      'A pessoa pode inspirar o texto, mas o protagonista é você.',
      'Use uma lembrança concreta: uma fala, um gesto, um objeto.',
      'Mostre uma escolha sua que nasceu desse valor.',
    ],
  },
  {
    id: 'trabalho-em-grupo',
    title: 'Quando o grupo discordou',
    text: 'Conte sobre uma situação em que você trabalhou em grupo e houve um conflito ou discordância importante. Como o grupo chegou a uma decisão e qual foi o seu papel nisso?',
    focus: 'Colaboração e liderança',
    tips: [
      'Mostre que você ouviu outras perspectivas.',
      'Liderança não é ganhar a discussão: é fazer o grupo avançar.',
      'Diga o que você faria diferente hoje.',
    ],
  },
  {
    id: 'por-que-inteli',
    title: 'O meu próximo passo',
    text: 'O que você já construiu até aqui que pode crescer no Inteli, e o que o Inteli ganha tendo você como aluno? Use fatos da sua trajetória para sustentar a resposta.',
    focus: 'Fit cultural',
    tips: [
      'Evite elogiar a faculdade: mostre a conexão com fatos seus.',
      'Cite algo específico (projetos, clubes, o modelo PBL) que pesquisou.',
      'Responda as duas perguntas: o que você ganha e o que você traz.',
    ],
  },
];

export function findPrompt(id: string): EssayPrompt | undefined {
  return essayPrompts.find((prompt) => prompt.id === id);
}
