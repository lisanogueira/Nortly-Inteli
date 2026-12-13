export const officialPromptSentences = [
  'Aqui no Inteli, acreditamos que jornadas de transformação são impulsionadas por desafios que nos movem.',
  'Por isso, convidamos você a compartilhar uma experiência marcante (um projeto, uma dificuldade ou uma descoberta) em que você se deparou com um problema complexo e se sentiu motivado(a) a resolvê-lo.',
  'Descreva como essa situação despertou sua busca por novos conhecimentos e como ela moldou suas aspirações.',
  'Detalhe de que forma o Inteli e a tecnologia são ferramentas essenciais para você continuar sua trajetória como agente de transformação, atuando em conjunto com outras pessoas para impactar positivamente o mundo.',
  'Olhando para a sua história, compartilhe o que te faz único(a).',
  'E, além disso, do que você mais se orgulha de ter realizado?',
  'Como a sua história de vida e aspirações futuras se conectam com o universo da tecnologia?',
  'Por que o Inteli é a melhor escolha, como instituição de ensino superior, para a sua jornada acadêmica e profissional?',
  'Aqui no Inteli, acreditamos que o autoconhecimento é ampliado ao refletirmos sobre as experiências que moldaram quem somos e influenciam nossas aspirações futuras.',
  'Por isso, convidamos você a compartilhar uma experiência marcante que ajudou a definir sua trajetória.',
  'Explique como essa experiência influenciou suas escolhas e como você vê o Inteli e Tecnologia como parte do seu caminho em direção ao futuro.',
  'A pílula azul permitirá que você esqueça o que aconteceu e permaneça na realidade virtual da Matriz, enquanto a vermelha o libertará dela e o conduzirá ao mundo real.',
  'Em um mundo dominado pela tecnologia e redes sociais, há uma constante simulação de realidades nas quais muitas vezes nos perdemos.',
  'Imagine uma situação no seu passado em que você tenha tomado a pílula vermelha e despertado para uma realidade desconfortável.',
  'Acreditamos que Jovens Transformadores são aqueles que encaram as adversidades da vida real como um programador encara o mundo ilusório da matriz: um problema a ser resolvido com as ferramentas corretas.',
  'Como você poderia, de forma concreta, transformar a realidade de outras pessoas que enfrentam a mesma dificuldade que você encontrou?',
];

export const overlapWindow = 8;

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/\p{M}/gu, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length > 0);
}

function windows(words: string[]): string[] {
  const result: string[] = [];
  for (let index = 0; index + overlapWindow <= words.length; index += 1) {
    result.push(words.slice(index, index + overlapWindow).join(' '));
  }
  return result;
}

const officialWindows = new Set(
  officialPromptSentences.flatMap((sentence) => windows(tokens(sentence))),
);

export function copiedFromOfficial(text: string): string | null {
  return windows(tokens(text)).find((window) => officialWindows.has(window)) ?? null;
}
