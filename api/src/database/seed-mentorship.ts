import { FakeConnectionProvider } from '../profile/services/fake-connection-provider';
import { mentorEmailOf, type SeedMentor } from './seed-mentors';
import type { SeedKit } from './seed-progress';
import type { SocialSeedKit } from './seed-social-kit';
import type { Tx } from './tx';

const millisecondsPerDay = 86_400_000;
const millisecondsPerHour = 3_600_000;
const applicationDaysAgo = 12;
const verificationDaysAgo = 10;
const approvedTrailDaysAgo = 5;
const reviewTrailDaysAgo = 2;
const seedReviewer = { id: 'seed', role: 'founder', requestId: null };
const seedChecklist = { linkedinMatches: true, roleConfirmed: true, motivationAdequate: true };

interface MentorProfile {
  title: string;
  bio: string;
  github: boolean;
}

export const mentorProfiles: Record<string, MentorProfile> = {
  'Carla Menezes': {
    title: 'Engenharia de Software · Comunidade Wave',
    bio: 'Passei no vestibular do Inteli na segunda tentativa e hoje sou mentora do Eixo Perfil na Wave. Ajudo com redação e storytelling.',
    github: true,
  },
  'Rafael Lima': {
    title: 'Ciência da Computação · Comunidade Wave',
    bio: 'Cuido do Eixo Prova na Wave. Gosto de explicar a resolução passo a passo.',
    github: false,
  },
  'Júlia Prado': {
    title: 'ADM Tech · Comunidade Wave',
    bio: 'Na Wave, treino candidatos para a dinâmica do Eixo Projeto.',
    github: true,
  },
  'Diego Santos': {
    title: 'Sistemas de Informação · Comunidade Wave',
    bio: 'Vim de escola pública e entrei com bolsa. Na Wave, respondo dúvidas sobre o processo e as bolsas.',
    github: false,
  },
};

const trails: Record<
  string,
  { name: string; career: string; steps: string[]; daysAgo: number; approved: boolean }
> = {
  'Carla Menezes': {
    name: 'Redação do zero à versão final',
    career: 'eixo-prova',
    steps: ['Mapa de histórias', 'Primeiro rascunho', 'Reescrita com a rubrica'],
    daysAgo: approvedTrailDaysAgo,
    approved: true,
  },
  'Rafael Lima': {
    name: 'Matemática da prova em 30 dias',
    career: 'eixo-prova',
    steps: ['Aritmética e funções', 'Combinatória e probabilidade'],
    daysAgo: reviewTrailDaysAgo,
    approved: false,
  },
};

export async function refreshMentorTexts(tx: Tx): Promise<number> {
  let updated = 0;
  for (const [name, profile] of Object.entries(mentorProfiles)) {
    const user = await tx.user.findUnique({ where: { email: mentorEmailOf(name) } });
    if (!user) continue;
    const result = await tx.mentorship.updateMany({
      where: { userId: user.id },
      data: { jobTitle: profile.title, bio: profile.bio },
    });
    updated += result.count;
  }
  return updated;
}

function daysBefore(now: Date, days: number): Date {
  return new Date(now.getTime() - days * millisecondsPerDay);
}

export async function seedMentorship(
  kit: SeedKit,
  social: SocialSeedKit,
  tx: Tx,
  now: Date,
  mentors: readonly SeedMentor[],
): Promise<void> {
  const linkedin = new FakeConnectionProvider({ NODE_ENV: 'development' });
  for (const mentor of mentors) {
    const profile = mentorProfiles[mentor.name];
    if (!profile) throw new Error(`Mentor ${mentor.name} has no seed profile`);
    kit.clock.set(daysBefore(now, applicationDaysAgo));
    await social.applyMentorship.execute(mentor.id, {
      linkedinUrl: await linkedin.connect('linkedin', mentor),
      jobTitle: profile.title,
      reason: 'Sou da Comunidade Wave e quero ajudar quem vai prestar o vestibular do Inteli.',
      consent: true,
    });
    await social.decisions.decideApplication(
      tx,
      {
        userId: mentor.id,
        decision: 'verified',
        reason: null,
        checklist: seedChecklist,
        version: 1,
        actor: seedReviewer,
      },
      daysBefore(now, verificationDaysAgo),
    );
    await social.mentorships.setBio(tx, mentor.id, profile.bio);
    if (profile.github) await social.profiles.connect(tx, mentor, 'github');
  }
  for (const mentor of mentors) {
    const trail = trails[mentor.name];
    if (!trail) continue;
    const submittedAt = daysBefore(now, trail.daysAgo);
    kit.clock.set(submittedAt);
    const { trail: created } = await social.submitTrail.execute(mentor.id, trail);
    if (trail.approved && created) {
      const decidedAt = new Date(submittedAt.getTime() + 2 * millisecondsPerHour);
      await social.trailDecisions.decideTrail(
        tx,
        {
          trailId: created.id,
          decision: 'approved',
          message: null,
          version: 1,
          actor: seedReviewer,
        },
        decidedAt,
      );
    }
  }
}
