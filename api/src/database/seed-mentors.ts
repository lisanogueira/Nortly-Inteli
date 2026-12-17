import { newId } from '../common/ids';
import type { Tx } from './tx';

export interface SeedMentor {
  id: string;
  name: string;
}

const mentorNames = ['Carla Menezes', 'Rafael Lima', 'Júlia Prado', 'Diego Santos'];

export function mentorEmailOf(name: string): string {
  const first = name.split(' ')[0] ?? name;
  const plain = first.normalize('NFD').replaceAll(/\p{Diacritic}/gu, '');
  return `${plain.toLowerCase()}@nortly.dev`;
}

export async function seedMentors(tx: Tx, passwordHash: string): Promise<SeedMentor[]> {
  const mentors: SeedMentor[] = [];
  for (const name of mentorNames) {
    const id = newId();
    await tx.user.create({
      data: { id, email: mentorEmailOf(name), name, passwordHash, provider: 'email', role: 'user' },
    });
    mentors.push({ id, name });
  }
  return mentors;
}
