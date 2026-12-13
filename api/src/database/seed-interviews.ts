import { seedCareers } from './seed-careers';
import type { Tx } from './tx';

const backEndPrompts = [
  { id: 'q-sobre-voce', prompt: 'Conte um pouco sobre você e por que escolheu o Inteli.' },
  {
    id: 'q-fracasso',
    prompt: 'Conte sobre uma vez em que algo deu errado e o que você fez depois.',
  },
  { id: 'q-pbl', prompt: 'Como você explicaria o aprendizado por projetos a um amigo?' },
  { id: 'q-projeto', prompt: 'Conte sobre um projeto que você construiu e o que aprendeu.' },
  { id: 'q-grupo', prompt: 'Como você age quando o seu grupo discorda de você?' },
];

const promptTemplates = [
  (name: string) => `O que você quer treinar no ${name}?`,
  (name: string) => `Como você explicaria o ${name} a outro candidato?`,
  (name: string) => `Qual parte do ${name} é mais difícil para você e por quê?`,
  () => 'Conte sobre um projeto que você construiu e o que aprendeu.',
  () => 'O que você faz quando trava em um problema?',
];

interface QuestionRow {
  id: string;
  careerId: string;
  position: number;
  prompt: string;
}

function rowsOf(careerId: string, name: string): QuestionRow[] {
  if (careerId === 'eixo-prova') {
    return backEndPrompts.map((question, index) => ({
      ...question,
      careerId,
      position: index + 1,
    }));
  }
  return promptTemplates.map((template, index) => ({
    id: `q-${careerId}-${index + 1}`,
    careerId,
    position: index + 1,
    prompt: template(name),
  }));
}

export async function seedInterviews(tx: Tx): Promise<void> {
  const data = seedCareers
    .filter((career) => career.published)
    .flatMap((career) => rowsOf(career.id, career.name));
  await tx.interviewQuestion.createMany({ data, skipDuplicates: true });
}
