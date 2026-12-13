import type { Tx } from './tx';

type Weights = Record<string, number>;

interface SeedDiscoveryOption {
  id: string;
  label: string;
  weights: Weights;
}

interface SeedDiscoveryQuestion {
  id: string;
  prompt: string;
  options: SeedDiscoveryOption[];
}

function option(id: string, label: string, weights: Weights): SeedDiscoveryOption {
  return { id, label, weights };
}

const questions: SeedDiscoveryQuestion[] = [
  {
    id: 'd1',
    prompt: 'Qual parte do processo seletivo mais te preocupa?',
    options: [
      option('d1-a', 'A prova de matemática', { 'eixo-prova': 2 }),
      option('d1-b', 'Escrever as duas redações', { 'eixo-perfil': 2 }),
      option('d1-c', 'A dinâmica em grupo', { 'eixo-projeto': 2 }),
      option('d1-d', 'Ainda não sei como funciona', { 'eixo-prova': 1, 'eixo-perfil': 1 }),
    ],
  },
  {
    id: 'd2',
    prompt: 'Como você se sai com questões de matemática contextualizadas?',
    options: [
      option('d2-a', 'Travo na interpretação do enunciado', { 'eixo-prova': 2 }),
      option('d2-b', 'Entendo, mas erro nas contas', { 'eixo-prova': 2 }),
      option('d2-c', 'Vou bem na maioria', { 'eixo-perfil': 1, 'eixo-projeto': 1 }),
      option('d2-d', 'Faz tempo que não estudo matemática', { 'eixo-prova': 2 }),
    ],
  },
  {
    id: 'd3',
    prompt: 'Se você tivesse que escrever 600 palavras sobre a sua história agora:',
    options: [
      option('d3-a', 'Não saberia por onde começar', { 'eixo-perfil': 2 }),
      option('d3-b', 'Tenho a história, mas não sei contar bem', { 'eixo-perfil': 2 }),
      option('d3-c', 'Escreveria tranquilo', { 'eixo-prova': 1 }),
      option('d3-d', 'Acho que não tenho uma história interessante', { 'eixo-perfil': 2 }),
    ],
  },
  {
    id: 'd4',
    prompt: 'Num trabalho em grupo, você costuma:',
    options: [
      option('d4-a', 'Ficar mais quieto', { 'eixo-projeto': 2 }),
      option('d4-b', 'Assumir tudo para dar certo', { 'eixo-projeto': 2 }),
      option('d4-c', 'Organizar e incluir todo mundo', { 'eixo-prova': 1 }),
      option('d4-d', 'Discutir até convencer os outros', { 'eixo-projeto': 2 }),
    ],
  },
  {
    id: 'd5',
    prompt: 'Você já prestou o vestibular do Inteli?',
    options: [
      option('d5-a', 'Não, vai ser a primeira vez', { 'eixo-prova': 1, 'eixo-perfil': 1 }),
      option('d5-b', 'Sim, parei na prova', { 'eixo-prova': 2 }),
      option('d5-c', 'Sim, passei da prova, mas não fui aprovado', {
        'eixo-perfil': 1,
        'eixo-projeto': 1,
      }),
      option('d5-d', 'Sim, fiquei na lista de espera', { 'eixo-perfil': 1, 'eixo-projeto': 1 }),
    ],
  },
  {
    id: 'd6',
    prompt: 'Como você prefere estudar?',
    options: [
      option('d6-a', 'Resolvendo muitas questões', { 'eixo-prova': 2 }),
      option('d6-b', 'Escrevendo e recebendo feedback', { 'eixo-perfil': 2 }),
      option('d6-c', 'Praticando com outras pessoas', { 'eixo-projeto': 2 }),
      option('d6-d', 'Seguindo um plano passo a passo', { 'eixo-prova': 1, 'eixo-perfil': 1 }),
    ],
  },
];

export async function seedDiscovery(tx: Tx): Promise<void> {
  await tx.discoveryQuestion.createMany({
    data: questions.map((question, index) => ({
      id: question.id,
      position: index + 1,
      prompt: question.prompt,
    })),
    skipDuplicates: true,
  });
  await tx.discoveryOption.createMany({
    data: questions.flatMap((question) =>
      question.options.map((candidate, index) => ({
        id: candidate.id,
        questionId: question.id,
        position: index + 1,
        label: candidate.label,
        weights: candidate.weights,
      })),
    ),
    skipDuplicates: true,
  });
}
