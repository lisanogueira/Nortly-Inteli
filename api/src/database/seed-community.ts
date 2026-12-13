import type { SeedMentor } from './seed-mentors';
import type { SeedKit } from './seed-progress';
import type { SeedCompetitor, SeedPeople, SocialSeedKit } from './seed-social-kit';

const millisecondsPerMinute = 60_000;
const anaPostText = 'Na regra de três inversa eu sempre me perco. Alguém tem um truque?';
const carlaAnswer =
  'Pergunte: se uma grandeza aumenta, a outra aumenta ou diminui? Se diminui, inverta a razão antes de multiplicar.';

interface Thread {
  author: string;
  text: string;
  tag: string;
  minutesAgo: number;
  replies: { author: string; text: string; minutesAgo: number }[];
  likers: number;
}

const threads: Thread[] = [
  {
    author: 'Carla Menezes',
    text: 'Dica para a prova: em questão de porcentagem seguida, multiplique os fatores. Quase todo mundo soma e erra.',
    tag: 'eixo-prova',
    minutesAgo: 20,
    replies: [
      { author: 'Bia', text: 'Valeu! Errei exatamente isso no simulado.', minutesAgo: 15 },
      { author: 'Caio', text: 'Salvando essa dica para amanhã.', minutesAgo: 10 },
    ],
    likers: 7,
  },
  {
    author: 'Rafael Lima',
    text: 'Fechei a Etapa 1 hoje. Alguém quer estudar funções junto amanhã?',
    tag: 'eixo-prova',
    minutesAgo: 60,
    replies: [
      { author: 'Bia', text: 'Eu topo! Que horas?', minutesAgo: 50 },
      { author: 'Rafael Lima', text: 'Vou criar uma sala daqui a pouco.', minutesAgo: 45 },
    ],
    likers: 5,
  },
];

function byName<T extends { name: string }>(people: readonly T[], name: string): T {
  const found = people.find((person) => person.name === name);
  if (!found) throw new Error(`Seed person ${name} is missing`);
  return found;
}

function momentsAgo(now: Date, minutes: number): Date {
  return new Date(now.getTime() - minutes * millisecondsPerMinute);
}

export async function seedCommunity(
  kit: SeedKit,
  social: SocialSeedKit,
  now: Date,
  people: SeedPeople,
): Promise<void> {
  const everyone: { id: string; name: string }[] = [...people.mentors, ...people.competitors];
  for (const thread of threads) {
    kit.clock.set(momentsAgo(now, thread.minutesAgo));
    const post = await social.publishPost.execute(byName(everyone, thread.author).id, {
      text: thread.text,
      tag: thread.tag,
    });
    for (const reply of thread.replies) {
      kit.clock.set(momentsAgo(now, reply.minutesAgo));
      await social.replyToPost.execute(byName(everyone, reply.author).id, post.id, {
        text: reply.text,
      });
    }
    await likeInTurn(kit, social, now, post.id, people.competitors, thread.likers);
  }
  await seedAnaThread(kit, social, now, people);
  await seedOthers(kit, social, now, people);
}

async function likeInTurn(
  kit: SeedKit,
  social: SocialSeedKit,
  now: Date,
  postId: string,
  competitors: readonly SeedCompetitor[],
  count: number,
): Promise<void> {
  kit.clock.set(momentsAgo(now, 5));
  for (const competitor of competitors.slice(0, count)) {
    await social.likePost.execute(competitor.id, postId);
  }
}

async function seedAnaThread(
  kit: SeedKit,
  social: SocialSeedKit,
  now: Date,
  people: SeedPeople,
): Promise<void> {
  const carla = byName<SeedMentor>(people.mentors, 'Carla Menezes');
  const igor = byName(people.competitors, 'Igor');
  kit.clock.set(momentsAgo(now, 3 * 60));
  await social.updateAbout.execute(people.ana, {
    situation: 'other-area',
    jobTitle: 'Analista administrativa',
  });
  const post = await social.publishPost.execute(people.ana, { text: anaPostText, tag: 'duvida' });
  kit.clock.set(momentsAgo(now, 2 * 60));
  await social.replyToPost.execute(carla.id, post.id, { text: carlaAnswer });
  await likeInTurn(kit, social, now, post.id, people.competitors.slice(4), 3);
  kit.clock.set(momentsAgo(now, 90));
  await social.publishPost.execute(igor.id, {
    text: 'Alguém indica um bom curso de SQL?',
    tag: 'duvida',
  });
  kit.clock.set(momentsAgo(now, 60));
  await social.blockPerson.execute(people.ana, { userId: igor.id });
}

async function seedOthers(
  kit: SeedKit,
  social: SocialSeedKit,
  now: Date,
  people: SeedPeople,
): Promise<void> {
  const duda = byName(people.competitors, 'Duda');
  kit.clock.set(momentsAgo(now, 30));
  await social.shareSticker.execute(duda.id, 'welcome', 'Comecei minha jornada no Nortly!');
}
